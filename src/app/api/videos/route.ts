import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isLocalDevelopmentAuthBypass } from '@/lib/local-development-auth';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import {
  VIDEOS_DB_PATH,
  UPLOAD_DIR,
  ensureUploadDir,
  readVideosDb,
  writeVideosDb,
  deleteExistingThumbnails,
  ensureDatedProjectDir,
  normalizeMonth,
  normalizeDay,
  normalizeYear,
  moveFile,
} from '@/lib/video-paths';
import { generateProxyAndPosters, FFMPEG_BIN } from '@/lib/video-proxy';
import { prisma } from '@/lib/db';
import { isJellyfinEnabled, jellyfinConfig } from '@/lib/jellyfin-config';
import { uploadToJellyfin, refreshJellyfinLibraryItem, getJellyfinLibraryPath } from '@/lib/jellyfin';

const CALENDAR_PATH = path.join(process.cwd(), 'projectlist', 'calendar-all-years-combined.json');

function readJson<T>(filePath: string): T {
  try {
    if (require('fs').existsSync(filePath)) {
      return JSON.parse(require('fs').readFileSync(filePath, 'utf-8'));
    }
  } catch (e) {
    console.warn('Failed to read JSON:', filePath, e);
  }
  return {} as T;
}

function writeJson(filePath: string, data: any): void {
  require('fs').mkdirSync(path.dirname(filePath), { recursive: true });
  require('fs').writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function normalizeString(str: string | null | undefined): string {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function calculateMatchScore(
  videoName: string,
  videoClient: string,
  videoBrand: string,
  eventDate: string,
  eventClient: string,
  eventBrand: string | null
): number {
  const normalizedVideo = normalizeString(videoName);
  const normalizedVideoClient = normalizeString(videoClient);
  const normalizedVideoBrand = normalizeString(videoBrand);
  const normalizedEventClient = normalizeString(eventClient);
  const normalizedEventBrand = normalizeString(eventBrand);
  const normalizedEventDate = normalizeString(eventDate);

  let score = 0;

  if (normalizedVideo.includes(normalizedEventClient)) {
    score += 40;
  }

  if (normalizedVideoClient && normalizedVideoClient.includes(normalizedEventClient)) {
    score += 30;
  }

  if (normalizedEventBrand && (normalizedVideo.includes(normalizedEventBrand) || normalizedVideoBrand.includes(normalizedEventBrand))) {
    score += 30;
  }

  const dateParts = normalizedEventDate.split('-');
  if (dateParts.length >= 3) {
    const year = dateParts[0];
    const month = dateParts[1].padStart(2, '0');
    const day = dateParts[2].padStart(2, '0');
    if (normalizedVideo.includes(year) || normalizedVideo.includes(month) || normalizedVideo.includes(day)) {
      score += 10;
    }
  }

  return score;
}

interface CalendarEvent {
  date: string;
  client: string;
  brand: string | null;
  venue: string | null;
  timeOfEvent: string | null;
}

interface CalendarMonth {
  month: string;
  year: string;
  projects: CalendarEvent[];
}

interface Video {
  id: string;
  filename: string;
  originalName: string;
  title: string;
  client: string;
  brand: string;
  projectId?: string | null;
  month?: string;
  year?: string;
  date?: string;
  [key: string]: any;
}

function findBestCalendarMatch(
  video: Video,
  calendar: Record<string, CalendarMonth>
): { event: CalendarEvent; monthKey: string; score: number } | null {
  let bestMatch: { event: CalendarEvent; monthKey: string; score: number } | null = null;
  const videoName = video.originalName || video.title;

  for (const [monthKey, monthData] of Object.entries(calendar)) {
    for (const event of monthData.projects) {
      const score = calculateMatchScore(
        videoName,
        video.client,
        video.brand,
        event.date,
        event.client,
        event.brand
      );

      if (score > 0 && (!bestMatch || score > bestMatch.score)) {
        bestMatch = { event, monthKey, score };
      }
    }
  }

  return bestMatch;
}

function linkVideoToCalendar(videoId: string): Video | null {
  const videos = readJson<Video[]>(VIDEOS_DB_PATH);
  const video = videos.find((v) => v.id === videoId);

  if (!video) {
    return null;
  }

  const calendar = readJson<Record<string, CalendarMonth>>(CALENDAR_PATH);
  const match = findBestCalendarMatch(video, calendar);

  if (match) {
    video.projectId = video.projectId || `${match.monthKey}-${match.event.date}`;
    video.month = normalizeMonth(match.monthKey.split('-')[0]);
    video.year = match.monthKey.split('-')[1];
    video.date = match.event.date;
    const eventDay = new Date(match.event.date).getDate();
    video.day = Number.isNaN(eventDay) ? video.day : normalizeDay(eventDay);
    video.updatedAt = new Date().toISOString();

    writeJson(VIDEOS_DB_PATH, videos);
  }

  return video;
}

function generateThumbnail(videoPath: string, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn(FFMPEG_BIN, [
      '-ss', '00:00:01',
      '-i', videoPath,
      '-vframes', '1',
      '-vf', 'scale=640:-1',
      '-q:v', '2',
      '-y',
      outputPath,
    ]);

    ffmpeg.stderr.on('data', () => { });
    ffmpeg.on('close', (code) => {
      if (code === 0 && require('fs').existsSync(outputPath)) {
        resolve(outputPath);
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });
    ffmpeg.on('error', (err) => {
      reject(err);
    });
  });
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session && !isLocalDevelopmentAuthBypass(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    ensureUploadDir();
    const videos = readVideosDb();

    const videosWithUrls = videos.map((video) => ({
      ...video,
      streamUrl: `/api/videos/${video.id}/stream`,
      thumbnailUrl: `/api/videos/${video.id}/thumbnail`,
    }));

    return NextResponse.json({ videos: videosWithUrls });
  } catch (error) {
    console.error('Failed to list videos:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const title = formData.get('title') as string;
    const projectId = formData.get('projectId') as string;
    const client = formData.get('client') as string;
    const brand = formData.get('brand') as string;

    if (!file) {
      return NextResponse.json({ error: 'Video file is required' }, { status: 400 });
    }

    // Store the upload as-is — no server-side transcoding.
    const originalName = file.name;
    const storedExt = path.extname(file.name) || '.mp4';
    const normalizeBase = `normalize-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const storedSourcePath = path.join(UPLOAD_DIR, 'temp', `${normalizeBase}-input${storedExt}`);
    const bytes = await file.arrayBuffer();
    try {
      mkdirSync(path.dirname(storedSourcePath), { recursive: true });
      writeFileSync(storedSourcePath, Buffer.from(bytes));
    } catch (writeError) {
      const message = writeError instanceof Error ? writeError.message : String(writeError);
      console.error('Failed to write uploaded file:', writeError);
      return NextResponse.json({ error: `Failed to save uploaded file: ${message}` }, { status: 500 });
    }
    const storedContentType = file.type || 'video/mp4';
    const storedSize = bytes.byteLength;

    const baseName = `${client}_${brand}_${projectId}`.replace(/[^a-zA-Z0-9_-]/g, '_') || 'upload';
    const filename = `${baseName}_${Date.now()}-${Math.random().toString(36).slice(2, 9)}${storedExt}`;

    let targetMonth = formData.get('month') as string | null;
    let targetDay = formData.get('day') as string | null;

    if (!targetMonth || !targetDay) {
      const now = new Date();
      targetMonth = targetMonth || now.toLocaleString('default', { month: 'long' });
      targetDay = targetDay || String(now.getDate());
    }

    const videoRecord = {
      id: `video-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      title: title || originalName,
      projectId: projectId || null,
      client: client || 'Unknown',
      brand: brand || '',
      filename,
      originalName,
      contentType: storedContentType,
      size: storedSize,
      path: '',
      thumbnailPath: null,
      jellyfinItemId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      uploadedBy: session.user.id,
      year: normalizeYear((formData.get('year') as string) || undefined),
      month: normalizeMonth(targetMonth),
      day: normalizeDay(targetDay),
    };

    // 1. Persist the record, then let calendar linking refine month/year so the
    //    folder computed below always matches the record's final fields.
    const videos = readVideosDb();
    videos.push(videoRecord);
    writeVideosDb(videos);

    try {
      linkVideoToCalendar(videoRecord.id);
    } catch (calendarError) {
      console.error('Failed to link video to calendar:', calendarError);
    }

    const updatedVideos = readVideosDb();
    const finalVideo = updatedVideos.find((v) => v.id === videoRecord.id) || videoRecord;

    // 2. Single canonical folder for the video AND its thumbnail, built from
    //    the FINAL record fields: upload/<year>/<month>/<client>_<projectCode>/
    const finalYear = normalizeYear(
      finalVideo.year || (finalVideo.date ? new Date(finalVideo.date).getFullYear() : undefined)
    );
    const finalMonth = normalizeMonth(finalVideo.month);
    const datedFolder = ensureDatedProjectDir(
      finalVideo.client || 'Unknown',
      finalVideo.projectId || 'unassigned',
      finalYear,
      finalMonth
    );
    const datedFilePath = path.join(datedFolder, filename);

    // Move the uploaded file into the canonical folder.
    try {
      moveFile(storedSourcePath, datedFilePath);
    } catch (moveError) {
      const message = moveError instanceof Error ? moveError.message : String(moveError);
      console.error('Failed to move uploaded file:', moveError);
      return NextResponse.json({ error: `Failed to organize uploaded file: ${message}` }, { status: 500 });
    }

    const thumbnailFilename = `${path.basename(filename, path.extname(filename))}.jpg`;
    const thumbnailPath = path.join(datedFolder, thumbnailFilename);

    deleteExistingThumbnails(filename, datedFolder);

    generateThumbnail(datedFilePath, thumbnailPath)
      .then(() => {
        const all = readVideosDb();
        const target = all.find((v) => v.id === videoRecord.id);
        if (target) {
          target.thumbnailPath = thumbnailPath;
          target.updatedAt = new Date().toISOString();
          writeVideosDb(all);
        }
      })
      .catch((err) => {
        console.error('Thumbnail generation failed:', err);
      });

    // Generate a lightweight web proxy + poster frames at 10/50/90%.
    generateProxyAndPosters(datedFilePath, datedFolder, path.basename(filename, path.extname(filename)))
      .then(({ proxyPath, posterPaths }) => {
        const all = readVideosDb();
        const target = all.find((v) => v.id === videoRecord.id);
        if (target) {
          if (proxyPath) target.proxyPath = proxyPath;
          if (posterPaths.length) target.posterPaths = posterPaths;

          // AI Auto Video Theme Logo: use a representative poster frame as thumbnail
          let aiThemeLogo = false;
          try {
            const settingsPath = path.join(process.cwd(), 'public', 'img', 'branding', 'settings.json');
            if (require('fs').existsSync(settingsPath)) {
              aiThemeLogo = JSON.parse(require('fs').readFileSync(settingsPath, 'utf-8'))?.aiThemeLogo === true;
            }
          } catch {}
          if (aiThemeLogo && posterPaths.length) {
            const themePoster = posterPaths[Math.floor(posterPaths.length / 2)];
            target.thumbnailPath = themePoster;
            target.updatedAt = new Date().toISOString();
            writeVideosDb(all);
            // mirror into prisma VideoThumbnail if present
            prisma.videoThumbnail.upsert({
              where: { videoId: videoRecord.id },
              update: { filePath: themePoster, filename: path.basename(themePoster), mimeType: 'image/jpeg' },
              create: { videoId: videoRecord.id, filename: path.basename(themePoster), filePath: themePoster, mimeType: 'image/jpeg' },
            }).catch(() => {});
          }

          target.updatedAt = new Date().toISOString();
          writeVideosDb(all);
        }
      })
      .catch((err) => {
        console.error('Proxy/poster generation failed:', err);
      });

    // 3. Record the final fields + paths back into the DB.
    finalVideo.path = datedFilePath;
    finalVideo.year = finalYear;
    finalVideo.month = finalMonth;
    finalVideo.updatedAt = new Date().toISOString();
    writeVideosDb(updatedVideos);

    const responseVideo = {
      ...finalVideo,
      streamUrl: `/api/videos/${videoRecord.id}/stream`,
      thumbnailUrl: `/api/videos/${videoRecord.id}/thumbnail`,
    };

    let jellyfinItemId: string | null = null;
    let jellyfinDownloadUrl: string | null = null;
    let jellyfinStreamUrl: string | null = null;

    if (isJellyfinEnabled()) {
      try {
        const { readFileSync } = require('fs');
        const fileBuffer = readFileSync(datedFilePath);
        const jellyfinSourcePath = datedFilePath.replace(UPLOAD_DIR, getJellyfinLibraryPath());
        const jellyfinResult = await uploadToJellyfin({
          file: new Blob([fileBuffer]),
          filename: originalName,
          sourcePath: jellyfinSourcePath,
        });

        if (jellyfinResult.jellyfinItemId) {
          jellyfinItemId = jellyfinResult.jellyfinItemId;
          jellyfinDownloadUrl = `${jellyfinConfig.url.replace(/\/$/, '')}/Items/${jellyfinResult.jellyfinItemId}/Download?api_key=${jellyfinConfig.apiKey}`;
          jellyfinStreamUrl = jellyfinResult.streamUrl || null;
          const allAfterJellyfin = readVideosDb();
          const targetAfterJellyfin = allAfterJellyfin.find((v) => v.id === videoRecord.id);
          if (targetAfterJellyfin) {
            targetAfterJellyfin.jellyfinItemId = jellyfinResult.jellyfinItemId;
            if (jellyfinResult.streamUrl) {
              targetAfterJellyfin.streamUrl = jellyfinResult.streamUrl;
            }
            targetAfterJellyfin.updatedAt = new Date().toISOString();
            writeVideosDb(allAfterJellyfin);
          }

          refreshJellyfinLibraryItem(jellyfinResult.jellyfinItemId).catch((err) => {
            console.error('Failed to refresh Jellyfin library item:', err);
          });
        }
      } catch (jellyfinError) {
        console.error('Jellyfin upload failed:', jellyfinError);
      }
    }

    const responseStreamUrl = jellyfinStreamUrl || responseVideo.streamUrl;
    const responseThumbnailUrl = jellyfinDownloadUrl || responseVideo.thumbnailUrl;

try {
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'video_ingested',
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          metadata: { videoId: videoRecord.id, title: videoRecord.title },
        },
      });
    } catch (e) {
      console.error('Failed to write audit log:', e);
    }

    return NextResponse.json({
      video: {
        ...responseVideo,
        streamUrl: responseStreamUrl,
        thumbnailUrl: responseThumbnailUrl,
        jellyfinItemId,
        jellyfinDownloadUrl,
        jellyfinStreamUrl,
      },
    });
  } catch (error) {
    console.error('Failed to upload video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

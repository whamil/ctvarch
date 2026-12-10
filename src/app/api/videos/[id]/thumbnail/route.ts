import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isLocalDevelopmentAuthBypass } from '@/lib/local-development-auth';
import { prisma } from '@/lib/db';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import {
  readVideosDb,
  writeVideosDb,
  deleteExistingThumbnails,
  getDatedProjectFolder,
  ensureDatedProjectDir,
  normalizeYear,
} from '@/lib/video-paths';

/** Resolve the canonical folder for a record: upload/<year>/<month>/<client>_<project> */
function videoFolder(video: any): string {
  const year = normalizeYear(
    video.year || (video.date ? new Date(video.date).getFullYear() : undefined)
  );
  return getDatedProjectFolder(
    video.client || 'Unknown',
    video.projectId || 'unassigned',
    year,
    video.month
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session && !isLocalDevelopmentAuthBypass(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const videos = readVideosDb();
    const video = videos.find((v) => v.id === id);

    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    let thumbnailRecord: Awaited<ReturnType<typeof prisma.videoThumbnail.findUnique>> | null = null;
    try {
      thumbnailRecord = await prisma.videoThumbnail.findUnique({
        where: { videoId: id },
      });
    } catch (error) {
      console.error('Failed to query thumbnail from database:', error);
    }

    const thumbnailPath = thumbnailRecord?.filePath || video.thumbnailPath;

    if (!thumbnailPath || !existsSync(/* turbopackIgnore: true */ thumbnailPath)) {
      const datedFolder = videoFolder(video);
      const thumbnailBaseName = thumbnailPath ? path.basename(thumbnailPath) : `${path.basename(video.filename, path.extname(video.filename))}.jpg`;
      const datedThumbPath = path.join(datedFolder, thumbnailBaseName);
      if (existsSync(datedThumbPath)) {
        const thumbnailBuffer = readFileSync(datedThumbPath);
        const ext = path.extname(datedThumbPath).toLowerCase();
        const mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';
        return new NextResponse(thumbnailBuffer, {
          status: 200,
          headers: {
            'Content-Type': mimeType,
            'Cache-Control': 'public, max-age=31536000',
          },
        });
      }
      const placeholderPath = path.join(process.cwd(), 'public', 'img', 'placeholder-thumbnail.svg');
      if (existsSync(placeholderPath)) {
        const placeholderBuffer = readFileSync(placeholderPath);
        return new NextResponse(placeholderBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'public, max-age=31536000',
          },
        });
      }
      return NextResponse.json({ error: 'Thumbnail not found' }, { status: 404 });
    }

    const thumbnailBuffer = readFileSync(/* turbopackIgnore: true */ thumbnailPath);
    const ext = path.extname(thumbnailPath).toLowerCase();
    const mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';
    return new NextResponse(thumbnailBuffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=31536000',
      },
    });
  } catch (error) {
    console.error('Failed to serve thumbnail:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const contentType = request.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
      return NextResponse.json({ error: 'Expected application/json' }, { status: 400 });
    }

    const body = await request.json();
    const dataUrl = body.dataUrl as string | undefined;
    const customFilename = (body.filename as string | undefined)?.trim();

    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Invalid thumbnail data' }, { status: 400 });
    }

    const videos = readVideosDb();
    const videoIndex = videos.findIndex((v) => v.id === id);

    if (videoIndex === -1) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const matches = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
    if (!matches) {
      return NextResponse.json({ error: 'Invalid image data URL format' }, { status: 400 });
    }

    const ext = matches[1] === 'jpeg' || matches[1] === 'jpg' ? 'jpg' : matches[1];
    let finalPath: string;
    let finalFilename: string;

    const datedFolder = videoFolder(videos[videoIndex]);

    deleteExistingThumbnails(videos[videoIndex].filename, datedFolder);

    if (customFilename) {
      const parsed = path.parse(customFilename);
      const safeBase = parsed.name.replace(/[^a-zA-Z0-9_-]/g, '_') || path.basename(videos[videoIndex].filename, path.extname(videos[videoIndex].filename));
      finalFilename = `${safeBase}.${ext}`;
      finalPath = path.join(datedFolder, finalFilename);
    } else {
      const baseName = path.basename(videos[videoIndex].filename, path.extname(videos[videoIndex].filename));
      finalFilename = `${baseName}.${ext}`;
      finalPath = path.join(datedFolder, finalFilename);
    }

    const buffer = Buffer.from(matches[2], 'base64');

    ensureDatedProjectDir(videos[videoIndex].client || 'Unknown', videos[videoIndex].projectId || 'unassigned', normalizeYear(videos[videoIndex].year || (videos[videoIndex].date ? new Date(videos[videoIndex].date).getFullYear() : undefined)), videos[videoIndex].month);

    writeFileSync(finalPath, buffer);

    videos[videoIndex].thumbnailPath = finalPath;
    videos[videoIndex].updatedAt = new Date().toISOString();
    writeVideosDb(videos);

    let dbError: string | null = null;
    try {
      await prisma.videoThumbnail.upsert({
        where: { videoId: id },
        update: {
          filename: finalFilename,
          filePath: finalPath,
          mimeType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          size: buffer.length,
        },
        create: {
          videoId: id,
          filename: finalFilename,
          filePath: finalPath,
          mimeType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          size: buffer.length,
        },
      });
    } catch (error) {
      dbError = error instanceof Error ? error.message : 'Failed to update thumbnail record';
      console.error('Failed to save thumbnail to database:', error);
    }

try {
      await prisma.auditLog.create({
        data: {
          userId: (session.user as any).id,
          action: 'thumbnail_edited',
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          metadata: { videoId: id },
        },
      });
    } catch (e) {
      console.error('Failed to write audit log:', e);
    }

    return NextResponse.json({
      thumbnailPath: finalPath,
      thumbnailUrl: `/api/videos/${id}/thumbnail`,
      ...(dbError ? { warning: dbError } : {}),
    });
  } catch (error) {
    console.error('Failed to save thumbnail:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

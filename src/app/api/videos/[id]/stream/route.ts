import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isLocalDevelopmentAuthBypass } from '@/lib/local-development-auth';
import { existsSync, statSync, createReadStream, unlinkSync } from 'fs';
import path from 'path';
import {
  readVideosDb,
  getDatedProjectFolder,
  getLegacyProjectFolder,
  normalizeYear,
  readTempDb,
  writeTempDb,
} from '@/lib/video-paths';
import { isJellyfinEnabled } from '@/lib/jellyfin-config';
import { getJellyfinStreamUrl } from '@/lib/jellyfin';

function resolveVideoPath(video: any): string {
  const year = normalizeYear(
    video.year || (video.date ? new Date(video.date).getFullYear() : undefined)
  );
  const datedFolder = getDatedProjectFolder(video.client || 'Unknown', video.projectId || 'unassigned', year, video.month);
  const datedPath = path.join(datedFolder, video.filename);
  if (existsSync(datedPath)) {
    return datedPath;
  }

  // Legacy fallback: old upload/<client>_<brand>_<project>/<MONTH>_<day>/ layout.
  const day = video.day || (video.date ? String(new Date(video.date).getDate()) : undefined);
  const legacyFolder = getLegacyProjectFolder(video.client, video.brand, video.projectId || 'unassigned', video.month, day);
  const legacyPath = path.join(legacyFolder, video.filename);
  if (existsSync(legacyPath)) {
    return legacyPath;
  }

  return datedPath;
}

function serveVideo(filePath: string, contentType: string, request: Request) {
  const stat = statSync(filePath);
  const fileSize = stat.size;
  const range = new Headers(request.headers).get('range');

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    const stream = createReadStream(filePath, { start, end });

    return new NextResponse(stream as any, {
      status: 206,
      headers: {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(chunkSize),
        'Content-Type': contentType || 'video/mp4',
        'Cache-Control': 'no-cache',
      },
    });
  }

  const stream = createReadStream(filePath);

  return new NextResponse(stream as any, {
    status: 200,
    headers: {
      'Content-Length': String(fileSize),
      'Content-Type': contentType || 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache',
    },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session && !isLocalDevelopmentAuthBypass(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tempVideos = readTempDb();
    const tempVideo = tempVideos.find((v) => v.id === id);

    if (tempVideo) {
      const filePath = tempVideo.path;

      if (!existsSync(filePath)) {
        const updatedTempDb = readTempDb().filter((v) => v.id !== id);
        writeTempDb(updatedTempDb);
        return NextResponse.json({ error: 'Transcoded video file not found' }, { status: 404 });
      }

      return serveVideo(filePath, tempVideo.contentType || 'video/mp4', request);
    }

    const videos = readVideosDb();
    const video = videos.find((v) => v.id === id);

    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    if (isJellyfinEnabled() && video.jellyfinItemId) {
      const jellyfinStreamUrl = await getJellyfinStreamUrl(video.jellyfinItemId);
      if (jellyfinStreamUrl) {
        return NextResponse.redirect(jellyfinStreamUrl, 302);
      }
    }

    const filePath = resolveVideoPath(video);

    if (!existsSync(filePath)) {
      return NextResponse.json({ error: 'Video file not found' }, { status: 404 });
    }

    return serveVideo(filePath, video.contentType || 'video/mp4', request);
  } catch (error) {
    console.error('Failed to stream video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tempVideos = readTempDb();
    const tempVideo = tempVideos.find((v) => v.id === id);

    if (!tempVideo) {
      return NextResponse.json({ error: 'Temp video not found' }, { status: 404 });
    }

    if (existsSync(tempVideo.path)) {
      try {
        unlinkSync(tempVideo.path);
      } catch (e) {
        console.warn('Failed to delete temp video file:', e);
      }
    }

    const updatedTempDb = readTempDb().filter((v) => v.id !== id);
    writeTempDb(updatedTempDb);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete temp video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

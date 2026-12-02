import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { readVideosDb, writeVideosDb, deleteVideoFile } from '@/lib/video-paths';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    const videos = readVideosDb();
    const index = videos.findIndex((v) => v.id === id);

    if (index === -1) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const updated = { ...videos[index] };

    if (typeof body.streamUrl === 'string') {
      updated.streamUrl = body.streamUrl;
    }
    if (typeof body.contentType === 'string') {
      updated.contentType = body.contentType;
    }
    if (typeof body.thumbnailPath === 'string') {
      updated.thumbnailPath = body.thumbnailPath;
    }

    updated.updatedAt = new Date().toISOString();
    videos[index] = updated;
    writeVideosDb(videos);

    return NextResponse.json({ video: updated });
  } catch (error) {
    console.error('Failed to update video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const videos = readVideosDb();
    const index = videos.findIndex((v) => v.id === id);

    if (index === -1) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const video = videos[index];
    deleteVideoFile(video);

    const updated = videos.filter((_v, i) => i !== index);
    writeVideosDb(updated);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

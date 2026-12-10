import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isLocalDevelopmentAuthBypass } from '@/lib/local-development-auth';
import { readVideosDb } from '@/lib/video-paths';
import { existsSync, readFileSync } from 'fs';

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

    const proxyPath = (video as any).proxyPath;
    if (!proxyPath || !existsSync(proxyPath)) {
      return NextResponse.json({ error: 'Proxy not available' }, { status: 404 });
    }

    const buffer = readFileSync(proxyPath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Cache-Control': 'public, max-age=31536000',
      },
    });
  } catch (error) {
    console.error('Failed to serve proxy:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

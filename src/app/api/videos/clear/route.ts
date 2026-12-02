import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { clearAllVideos } from '@/lib/video-paths';

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    clearAllVideos();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to clear videos:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

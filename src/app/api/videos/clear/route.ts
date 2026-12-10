import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { clearAllVideos } from '@/lib/video-paths';
import { prisma } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    clearAllVideos();

    try {
      await prisma.auditLog.create({
        data: {
          userId: (session.user as any).id,
          action: 'videos_cleared',
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
        },
      });
    } catch (e) {
      console.error('Failed to write audit log:', e);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to clear videos:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

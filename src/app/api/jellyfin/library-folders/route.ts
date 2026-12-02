import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getJellyfinLibraryFolders } from '@/lib/jellyfin';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const folders = await getJellyfinLibraryFolders();
  return NextResponse.json({ folders });
}

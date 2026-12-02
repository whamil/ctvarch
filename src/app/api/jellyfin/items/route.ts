import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getJellyfinItems } from '@/lib/jellyfin';

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const searchTerm = url.searchParams.get('searchTerm') || undefined;
  const mediaType = url.searchParams.get('mediaType') || undefined;
  const libraryFolderId = url.searchParams.get('libraryFolderId') || undefined;
  const startIndex = Number(url.searchParams.get('startIndex') || 0);
  const limit = Number(url.searchParams.get('limit') || 50);
  const sortBy = url.searchParams.get('sortBy') || 'SortName';
  const sortOrder = (url.searchParams.get('sortOrder') as 'Ascending' | 'Descending') || 'Ascending';

  const { items, totalRecordCount } = await getJellyfinItems({
    searchTerm,
    mediaType,
    libraryFolderId,
    startIndex,
    limit,
    sortBy,
    sortOrder,
  });

  return NextResponse.json({ items, totalRecordCount });
}

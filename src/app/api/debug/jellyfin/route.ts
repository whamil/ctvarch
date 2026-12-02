import { NextResponse } from 'next/server';
import { isJellyfinEnabled, jellyfinConfig } from '@/lib/jellyfin-config';

export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 });
  }

  const mask = (value: string) => (value ? `${value.slice(0, 4)}...${value.slice(-4)}` : '');

  return NextResponse.json({
    enabled: isJellyfinEnabled(),
    url: jellyfinConfig.url || null,
    urlMasked: mask(jellyfinConfig.url),
    apiKeyMasked: mask(jellyfinConfig.apiKey),
    uploadLibraryId: jellyfinConfig.uploadLibraryId || null,
    nodeEnv: process.env.NODE_ENV,
  });
}

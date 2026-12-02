import { NextResponse } from 'next/server';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import path from 'path';

const LIVESTREAM_CONFIG_PATH = path.join(process.cwd(), 'projectlist', 'livestream.json');

export const dynamic = 'force-dynamic';

function readLivestreamConfig(): { url: string } {
  try {
    if (existsSync(LIVESTREAM_CONFIG_PATH)) {
      const data = JSON.parse(readFileSync(LIVESTREAM_CONFIG_PATH, 'utf-8'));
      return { url: data.url || process.env.LIVESTREAM_URL || '' };
    }
  } catch (e) {
    console.warn('Failed to read livestream config:', e);
  }
  return { url: process.env.LIVESTREAM_URL || '' };
}

function writeLivestreamConfig(data: { url: string }) {
  writeFileSync(LIVESTREAM_CONFIG_PATH, JSON.stringify(data, null, 2));
}

export async function GET() {
  const config = readLivestreamConfig();
  return NextResponse.json(config);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const url = typeof body?.url === 'string' ? body.url.trim() : '';
    writeLivestreamConfig({ url });
    return NextResponse.json({ success: true, url });
  } catch (err) {
    console.error('Failed to save livestream config:', err);
    return NextResponse.json({ error: 'Failed to save livestream configuration.' }, { status: 500 });
  }
}

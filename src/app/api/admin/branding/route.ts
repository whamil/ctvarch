import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canAccessAdmin } from '@/lib/rbac';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs';
import path from 'path';

const LOGO_DIR = path.join(process.cwd(), 'public', 'img', 'branding');
const LOGO_FILENAME = 'logo.svg';
const LOGO_PATH = path.join(LOGO_DIR, LOGO_FILENAME);
const BRANDING_PATH = path.join(LOGO_DIR, 'branding.json');

const DEFAULT_BRANDING = {
  dashboard_title: 'Media Coverage Dashboard',
  sidebar_title: 'ARCHIVE FILTERS',
  sidebar_subtitle: 'Systematic Broadcast Data',
  primary_color: '#6750A4',
  font_family: 'Roboto',
  logo_url: '/img/branding/logo.svg',
};

type Branding = typeof DEFAULT_BRANDING;

function ensureLogoDir() {
  try {
    mkdirSync(LOGO_DIR, { recursive: true });
  } catch {
    // directory may already exist
  }
}

function readBranding(): Branding {
  try {
    if (existsSync(BRANDING_PATH)) {
      const raw = readFileSync(BRANDING_PATH, 'utf-8');
      return { ...DEFAULT_BRANDING, ...JSON.parse(raw) };
    }
  } catch (error) {
    console.error('Failed to read branding file:', error);
  }
  return { ...DEFAULT_BRANDING };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
    if (!userRole || !canAccessAdmin(userRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ branding: readBranding() });
  } catch (error) {
    console.error('Failed to load branding:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
    if (!userRole || !canAccessAdmin(userRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const current = readBranding();

    const stringFields: (keyof Branding)[] = [
      'dashboard_title',
      'sidebar_title',
      'sidebar_subtitle',
      'primary_color',
      'font_family',
      'logo_url',
    ];

    const next: Branding = { ...current };
    for (const field of stringFields) {
      if (typeof body[field] === 'string') {
        (next as Record<string, unknown>)[field] = body[field];
      }
    }

    ensureLogoDir();
    writeFileSync(BRANDING_PATH, JSON.stringify(next, null, 2), 'utf-8');

    return NextResponse.json({ success: true, branding: next });
  } catch (error) {
    console.error('Failed to update branding:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
    if (!userRole || !canAccessAdmin(userRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('logo') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Logo file is required' }, { status: 400 });
    }

    ensureLogoDir();

    const buffer = Buffer.from(await file.arrayBuffer());
    writeFileSync(LOGO_PATH, buffer);

    return NextResponse.json({
      success: true,
      logo_url: '/img/branding/logo.svg',
    });
  } catch (error) {
    console.error('Failed to upload logo:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

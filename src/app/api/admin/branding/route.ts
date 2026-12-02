import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canAccessAdmin } from '@/lib/rbac';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';

const LOGO_DIR = path.join(process.cwd(), 'public', 'img', 'branding');
const LOGO_FILENAME = 'logo.svg';
const LOGO_PATH = path.join(LOGO_DIR, LOGO_FILENAME);

function ensureLogoDir() {
  try {
    mkdirSync(LOGO_DIR, { recursive: true });
  } catch {
    // directory may already exist
  }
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

    const logoUrl = '/img/branding/logo.svg';

    return NextResponse.json({
      branding: {
        dashboard_title: 'Media Coverage Dashboard',
        sidebar_title: 'ARCHIVE FILTERS',
        sidebar_subtitle: 'Systematic Broadcast Data',
        primary_color: '#6750A4',
        font_family: 'Roboto',
        logo_url: logoUrl,
      },
    });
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
    return NextResponse.json({ success: true, branding: body });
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

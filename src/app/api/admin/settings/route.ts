import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canAccessAdmin } from '@/lib/rbac';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import path from 'path';

const SETTINGS_DIR = path.join(process.cwd(), 'public', 'img', 'branding');
const SETTINGS_PATH = path.join(SETTINGS_DIR, 'settings.json');

interface AppSettings {
  aiThemeLogo: boolean;
}

const DEFAULT_SETTINGS: AppSettings = { aiThemeLogo: false };

function readSettings(): AppSettings {
  try {
    if (existsSync(SETTINGS_PATH)) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8')) };
    }
  } catch (error) {
    console.error('Failed to read settings file:', error);
  }
  return { ...DEFAULT_SETTINGS };
}

function writeSettings(settings: AppSettings) {
  try {
    mkdirSync(SETTINGS_DIR, { recursive: true });
  } catch {}
  writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf-8');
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

    return NextResponse.json({ settings: readSettings() });
  } catch (error) {
    console.error('Failed to load settings:', error);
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
    const current = readSettings();
    const next: AppSettings = { ...current };

    if (typeof body.aiThemeLogo === 'boolean') {
      next.aiThemeLogo = body.aiThemeLogo;
    }

    writeSettings(next);
    return NextResponse.json({ success: true, settings: next });
  } catch (error) {
    console.error('Failed to update settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
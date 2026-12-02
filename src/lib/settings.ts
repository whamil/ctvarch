import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import path from 'path';

const SETTINGS_PATH = path.join(process.cwd(), 'projectlist', 'settings.json');

export interface AppSettings {
  [key: string]: any;
}

function ensureSettingsDir() {
  const dir = path.dirname(SETTINGS_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

export function readSettings(): AppSettings {
  try {
    if (existsSync(SETTINGS_PATH)) {
      return JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    }
  } catch (e) {
    console.warn('Failed to read settings:', e);
  }
  return {};
}

export function writeSettings(settings: AppSettings): AppSettings {
  ensureSettingsDir();
  const current = readSettings();
  const updated = { ...current, ...settings };
  writeFileSync(SETTINGS_PATH, JSON.stringify(updated, null, 2));
  return updated;
}

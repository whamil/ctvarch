import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, copyFileSync, unlinkSync, rmSync } from 'fs';
import path from 'path';

export const UPLOAD_DIR = path.join(process.cwd(), 'upload');
export const VIDEOS_DB_PATH = path.join(process.cwd(), 'projectlist', 'videos.json');

const MONTH_MAP: Record<string, string> = {
  jan: 'JAN', january: 'JAN',
  feb: 'FEB', february: 'FEB',
  mar: 'MAR', march: 'MAR',
  apr: 'APR', april: 'APR',
  may: 'MAY',
  jun: 'JUN', june: 'JUN',
  jul: 'JUL', july: 'JUL',
  aug: 'AUG', august: 'AUG',
  sep: 'SEP', sept: 'SEP', september: 'SEP',
  oct: 'OCT', october: 'OCT',
  nov: 'NOV', november: 'NOV',
  dec: 'DEC', december: 'DEC',
};

/** Normalize any month string to a 3-letter code ("August" -> "AUG"). */
export function normalizeMonth(month: string | null | undefined): string {
  const key = (month || '').trim().toLowerCase();
  if (!key) return 'UNKNOWN';
  return MONTH_MAP[key] || key.toUpperCase();
}

/** Normalize a day value ("05"/5 -> "5", invalid -> "UNKNOWN"). */
export function normalizeDay(day: string | number | null | undefined): string {
  const raw = String(day ?? '').trim();
  if (!raw) return 'UNKNOWN';
  const cleaned = raw.replace(/^0+(?=\d)/, '');
  return cleaned.replace(/[^a-zA-Z0-9_-]/g, '_') || 'UNKNOWN';
}

/** Normalize a year value ("2026" -> "2026", missing -> current year). */
export function normalizeYear(year: string | number | null | undefined): string {
  const raw = String(year ?? '').trim();
  if (/^\d{4}$/.test(raw)) return raw;
  if (raw) return raw.replace(/[^a-zA-Z0-9_-]/g, '_');
  return String(new Date().getFullYear());
}

const MONTH_NUMBERS: Record<string, string> = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
  JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
};

/** Folder month segment: "JAN" -> "01JAN", "August" -> "08AUG". */
export function normalizeMonthCode(month: string | null | undefined): string {
  const code = normalizeMonth(month);
  const num = MONTH_NUMBERS[code];
  return num ? `${num}${code}` : code;
}

/**
 * Canonical single folder for a video + its thumbnail:
 *   upload/<year>/<01JAN..12DEC>/<client>_<projectCode>/
 */
export function getDatedProjectFolder(client: string, projectCode: string, year: string, month: string): string {
  const safeClient = (client || 'Unknown').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeProject = (projectCode || 'unassigned').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeYear = normalizeYear(year);
  const safeMonth = normalizeMonthCode(month).replace(/[^a-zA-Z0-9_-]/g, '_');
  const folderName = `${safeClient}${safeProject ? '_' + safeProject : ''}`;
  return path.join(UPLOAD_DIR, safeYear, safeMonth, folderName);
}

/**
 * Legacy (pre-2026) project folder: upload/<client>_<brand>_<project>/<MONTH>_<day>/
 * Used only as a lookup fallback for records created before the remap.
 */
export function getLegacyProjectFolder(client: string, brand: string, projectCode: string, month: string, day: string): string {
  const safeClient = (client || 'Unknown').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeBrand = (brand || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeProject = (projectCode || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeMonth = normalizeMonth(month).replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeDay = normalizeDay(day);
  const folderName = `${safeClient}_${safeBrand}${safeProject ? '_' + safeProject : ''}`;
  return path.join(UPLOAD_DIR, folderName, `${safeMonth}_${safeDay}`);
}

export function ensureDatedProjectDir(client: string, projectCode: string, year: string, month: string): string {
  const folder = getDatedProjectFolder(client, projectCode, year, month);
  if (!existsSync(folder)) {
    mkdirSync(folder, { recursive: true });
  }
  return folder;
}

export function ensureUploadDir(): void {
  const uploadDir = UPLOAD_DIR;
  if (!existsSync(uploadDir)) {
    mkdirSync(uploadDir, { recursive: true });
  }
}

export function readVideosDb(): any[] {
  try {
    if (existsSync(VIDEOS_DB_PATH)) {
      return JSON.parse(readFileSync(VIDEOS_DB_PATH, 'utf-8'));
    }
  } catch (e) {
    console.warn('Failed to read videos DB:', e);
  }
  return [];
}

export function writeVideosDb(videos: any[]): void {
  mkdirSync(path.dirname(VIDEOS_DB_PATH), { recursive: true });
  writeFileSync(VIDEOS_DB_PATH, JSON.stringify(videos, null, 2));
}

export function deleteExistingThumbnails(videoFilename: string, folder?: string): void {
  const baseName = path.basename(videoFilename, path.extname(videoFilename));
  const extensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const targetFolder = folder || UPLOAD_DIR;

  for (const ext of extensions) {
    const thumbPath = path.join(targetFolder, `${baseName}${ext}`);
    if (existsSync(thumbPath)) {
      try {
        unlinkSync(thumbPath);
      } catch (e) {
        console.warn(`Failed to delete existing thumbnail: ${thumbPath}`, e);
      }
    }
  }
}

export function moveFile(src: string, dest: string): void {
  try {
    renameSync(src, dest);
  } catch {
    copyFileSync(src, dest);
    unlinkSync(src);
  }
}

export function getTempDir(): string {
  return path.join(UPLOAD_DIR, 'temp');
}

export function getTempDbPath(): string {
  return path.join(getTempDir(), 'transcoded.json');
}

export function readTempDb(): any[] {
  try {
    const tempDbPath = getTempDbPath();
    if (existsSync(tempDbPath)) {
      return JSON.parse(readFileSync(tempDbPath, 'utf-8'));
    }
  } catch (e) {
    console.warn('Failed to read temp DB:', e);
  }
  return [];
}

export function writeTempDb(tempDb: any[]): void {
  const tempDbPath = getTempDbPath();
  mkdirSync(path.dirname(tempDbPath), { recursive: true });
  writeFileSync(tempDbPath, JSON.stringify(tempDb, null, 2));
}

export function deleteVideoFile(video: any): void {
  const targets = new Set<string>();

  if (video.path && existsSync(video.path)) {
    targets.add(video.path);
  }

  if (video.thumbnailPath && existsSync(video.thumbnailPath)) {
    targets.add(video.thumbnailPath);
  }

  const baseName = path.basename(video.filename || '', path.extname(video.filename || ''));
  const datedFolder = getDatedProjectFolder(
    video.client || 'Unknown',
    video.projectId || 'unassigned',
    video.year,
    video.month
  );
  if (existsSync(datedFolder)) {
    const extensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v', '.jpg', '.jpeg', '.png', '.webp'];
    for (const ext of extensions) {
      const candidate = path.join(datedFolder, `${baseName}${ext}`);
      if (existsSync(candidate)) {
        targets.add(candidate);
      }
    }
  }

  for (const target of targets) {
    try {
      unlinkSync(target);
    } catch (e) {
      console.warn(`Failed to delete file: ${target}`, e);
    }
  }
}

export function clearAllVideos(): void {
  const videos = readVideosDb();
  for (const video of videos) {
    deleteVideoFile(video);
  }

  if (existsSync(UPLOAD_DIR)) {
    try {
      rmSync(UPLOAD_DIR, { recursive: true, force: true });
    } catch (e) {
      console.warn('Failed to remove upload directory:', e);
    }
  }

  writeVideosDb([]);
}

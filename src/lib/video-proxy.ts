import { spawn } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';

const FFMPEG_CANDIDATES = [
  'ffmpeg',
  '/opt/homebrew/bin/ffmpeg',
  '/usr/local/bin/ffmpeg',
  '/usr/bin/ffmpeg',
];

const FFPROBE_CANDIDATES = [
  'ffprobe',
  '/opt/homebrew/bin/ffprobe',
  '/usr/local/bin/ffprobe',
  '/usr/bin/ffprobe',
];

function resolveBin(candidates: string[]): string {
  for (const c of candidates) {
    if (c.includes(path.sep)) {
      if (existsSync(c)) return c;
    } else {
      // search PATH
      const dirs = (process.env.PATH || '').split(path.delimiter);
      for (const dir of dirs) {
        const full = path.join(dir, c);
        if (existsSync(full)) return full;
      }
    }
  }
  return candidates[0];
}

const FFMPEG = resolveBin(FFMPEG_CANDIDATES);
const FFPROBE = resolveBin(FFPROBE_CANDIDATES);
export const FFMPEG_BIN = FFMPEG;
export const FFPROBE_BIN = FFPROBE;

export interface ProxyResult {
  proxyPath: string | null;
  posterPaths: string[];
}

function runFfmpeg(args: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn(FFMPEG, args);
    proc.stderr.on('data', () => {});
    proc.on('close', (code) => resolve(code === 0));
    proc.on('error', () => resolve(false));
  });
}

function probeDuration(videoPath: string): Promise<number> {
  return new Promise((resolve) => {
    const proc = spawn(FFPROBE, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      videoPath,
    ]);
    let out = '';
    proc.stdout.on('data', (d) => { out += d.toString(); });
    proc.on('close', () => {
      const n = parseFloat(out.trim());
      resolve(Number.isFinite(n) && n > 0 ? n : 0);
    });
    proc.on('error', () => resolve(0));
  });
}

export async function generateProxyAndPosters(
  videoPath: string,
  outputDir: string,
  baseName: string
): Promise<ProxyResult> {
  const result: ProxyResult = { proxyPath: null, posterPaths: [] };

  const duration = await probeDuration(videoPath);
  const timestamps = duration > 0
    ? [0.1, 0.5, 0.9].map((p) => Math.max(0, duration * p))
    : [1];

  const proxyPath = path.join(outputDir, `${baseName}_proxy.mp4`);
  const ok = await runFfmpeg([
    '-y',
    '-i', videoPath,
    '-vf', 'scale=-2:720',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '28',
    '-c:a', 'aac',
    '-b:a', '96k',
    '-movflags', '+faststart',
    proxyPath,
  ]);
  if (ok && existsSync(proxyPath)) {
    result.proxyPath = proxyPath;
  }

  for (let i = 0; i < timestamps.length; i++) {
    const ts = timestamps[i];
    const posterPath = path.join(outputDir, `${baseName}_poster_${Math.round([10, 50, 90][i] ?? (i + 1) * 33)}.jpg`);
    const pOk = await runFfmpeg([
      '-y',
      '-ss', ts.toFixed(2),
      '-i', videoPath,
      '-vframes', '1',
      '-vf', 'scale=640:-1',
      '-q:v', '3',
      posterPath,
    ]);
    if (pOk && existsSync(posterPath)) {
      result.posterPaths.push(posterPath);
    }
  }

  return result;
}

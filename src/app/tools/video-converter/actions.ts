'use server';

import { spawn } from 'child_process';
import path from 'path';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'fs';

const TRANSCODE_DIR = path.join(process.cwd(), 'upload', 'transcoded');

function ensureTranscodeDir() {
  if (!existsSync(TRANSCODE_DIR)) {
    mkdirSync(TRANSCODE_DIR, { recursive: true });
  }
}

export async function startTranscodeAction(formData: FormData): Promise<{ taskId: string; status: string } | { error: string }> {
  try {
    ensureTranscodeDir();
    const file = formData.get('file') as File | null;
    const preset = (formData.get('preset') as string) || 'Fast 1080p30';

    if (!file) {
      return { error: 'Video file is required' };
    }

    const taskId = `transcode-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const inputExt = path.extname(file.name) || '.mp4';
    const inputPath = path.join(TRANSCODE_DIR, `${taskId}-input${inputExt}`);
    const outputPath = path.join(TRANSCODE_DIR, `${taskId}-output.mp4`);

    const bytes = Buffer.from(await file.arrayBuffer());
    writeFileSync(inputPath, bytes);

    const task = {
      taskId,
      status: 'pending',
      progress: 0,
      eta: null,
      preset,
      inputPath,
      outputPath,
      error: null,
      createdAt: new Date().toISOString(),
    };
    writeFileSync(path.join(TRANSCODE_DIR, `${taskId}.json`), JSON.stringify(task, null, 2));

    // Run transcode in background
    runTranscode(taskId, inputPath, outputPath);

    return { taskId, status: 'started' };
  } catch (err) {
    console.error('Failed to start transcode:', err);
    return { error: err instanceof Error ? err.message : 'Failed to start transcoding' };
  }
}

function runTranscode(taskId: string, inputPath: string, outputPath: string) {
  const taskPath = path.join(TRANSCODE_DIR, `${taskId}.json`);
  function updateTask(patch: Record<string, any>) {
    try {
      const existing = JSON.parse(readFileSync(taskPath, 'utf-8'));
      const updated = { ...existing, ...patch };
      writeFileSync(taskPath, JSON.stringify(updated, null, 2));
    } catch (e) {
      console.error('Failed to update transcode task:', e);
    }
  }

  updateTask({ status: 'processing' });

  const ffmpegBin = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg', 'ffmpeg']
    .find((c) => (c.includes('/') ? existsSync(c) : true)) || 'ffmpeg';

  const args = [
    '-y',
    '-i', inputPath,
    '-vf', 'scale=-2:1080',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '23',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    outputPath,
  ];

  const proc = spawn(ffmpegBin, args);
  let duration = 0;
  let lastPercent = 0;

  proc.stderr.on('data', (data) => {
    const text = data.toString();
    const durMatch = text.match(/Duration:\s*(\d+):(\d+):(\d+)\.(\d+)/);
    if (durMatch && duration === 0) {
      const h = parseInt(durMatch[1], 10);
      const m = parseInt(durMatch[2], 10);
      const s = parseInt(durMatch[3], 10);
      duration = h * 3600 + m * 60 + s;
    }
    const timeMatch = text.match(/time=(\d+):(\d+):(\d+)\.(\d+)/);
    if (timeMatch && duration > 0) {
      const h = parseInt(timeMatch[1], 10);
      const m = parseInt(timeMatch[2], 10);
      const s = parseInt(timeMatch[3], 10);
      const current = h * 3600 + m * 60 + s;
      const percent = Math.min(99, Math.round((current / duration) * 100));
      if (percent !== lastPercent) {
        lastPercent = percent;
        updateTask({ progress: percent, status: 'processing' });
      }
    }
  });

  proc.on('close', (code) => {
    if (code === 0 && existsSync(outputPath)) {
      updateTask({ status: 'completed', progress: 100, outputPath });
    } else {
      updateTask({ status: 'failed', error: `ffmpeg exited with code ${code}` });
    }
  });

  proc.on('error', (err) => {
    updateTask({ status: 'failed', error: err.message });
  });
}

export async function getTranscodeStatus(taskId: string) {
  const taskPath = path.join(TRANSCODE_DIR, `${taskId}.json`);
  if (!existsSync(taskPath)) {
    return { status: 'not_found' };
  }
  return JSON.parse(readFileSync(taskPath, 'utf-8'));
}
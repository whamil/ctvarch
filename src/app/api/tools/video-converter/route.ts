import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import { existsSync } from 'fs';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '100mb',
    },
  },
};

const TRANSCODE_DIR = path.join(process.cwd(), 'upload', 'transcoded');

function ensureTranscodeDir() {
  if (!existsSync(TRANSCODE_DIR)) {
    require('fs').mkdirSync(TRANSCODE_DIR, { recursive: true });
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const taskId = searchParams.get('taskId');

  if (!taskId) {
    return NextResponse.json({ error: 'taskId is required' }, { status: 400 });
  }

  const taskPath = path.join(TRANSCODE_DIR, `${taskId}.json`);
  if (!existsSync(taskPath)) {
    return NextResponse.json({ status: 'not_found' });
  }

  const task = JSON.parse(require('fs').readFileSync(taskPath, 'utf-8'));
  return NextResponse.json(task);
}

export async function POST(request: NextRequest) {
  try {
    ensureTranscodeDir();
    const formData = await request.formData().catch((e) => {
      throw new Error(`Failed to parse upload: ${e instanceof Error ? e.message : String(e)}`);
    });
    const file = formData.get('file') as File | null;
    const preset = (formData.get('preset') as string) || 'Fast 1080p30';

    if (!file) {
      return NextResponse.json({ error: 'Video file is required' }, { status: 400 });
    }

    const taskId = `transcode-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const inputExt = path.extname(file.name) || '.mp4';
    const inputPath = path.join(TRANSCODE_DIR, `${taskId}-input${inputExt}`);
    const outputPath = path.join(TRANSCODE_DIR, `${taskId}-output.mp4`);

    const bytes = Buffer.from(await file.arrayBuffer());
    require('fs').writeFileSync(inputPath, bytes);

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

    require('fs').writeFileSync(path.join(TRANSCODE_DIR, `${taskId}.json`), JSON.stringify(task, null, 2));

    startTranscode(taskId, inputPath, outputPath, preset);

    return NextResponse.json({ taskId, status: 'started' });
  } catch (err) {
    console.error('Failed to start transcode:', err);
    return NextResponse.json({ error: 'Failed to start transcoding' }, { status: 500 });
  }
}

function startTranscode(taskId: string, inputPath: string, outputPath: string, _preset: string) {
  const taskPath = path.join(TRANSCODE_DIR, `${taskId}.json`);

  function updateTask(patch: Record<string, any>) {
    try {
      const existing = JSON.parse(require('fs').readFileSync(taskPath, 'utf-8'));
      const updated = { ...existing, ...patch };
      require('fs').writeFileSync(taskPath, JSON.stringify(updated, null, 2));
    } catch (e) {
      console.error('Failed to update transcode task:', e);
    }
  }

  updateTask({ status: 'processing' });

  // Resolve ffmpeg binary (Homebrew on macOS may not be on PATH).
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

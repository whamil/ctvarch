import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import { existsSync } from 'fs';

export const dynamic = 'force-dynamic';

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
    const formData = await request.formData();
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

function startTranscode(taskId: string, inputPath: string, outputPath: string, preset: string) {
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

  const args = [
    '-i', inputPath,
    '--preset', preset,
    '-o', outputPath,
    '-v', '1',
  ];

  const hb = spawn('HandBrakeCLI', args, {
    env: { ...process.env, HANDBRAKE_LOG_LEVEL: '1' },
  });

  let lastPercent = 0;

  hb.stderr.on('data', (data) => {
    const text = data.toString();
    const match = text.match(/Encoding:.*?(\d+\.\d+)%/);
    if (match) {
      const percent = parseFloat(match[1]);
      if (percent !== lastPercent) {
        lastPercent = percent;
        updateTask({
          progress: Math.min(percent, 100),
          status: percent >= 100 ? 'completed' : 'processing',
        });
      }
    }
  });

  hb.on('close', (code) => {
    if (code === 0 && existsSync(outputPath)) {
      updateTask({ status: 'completed', progress: 100, outputPath });
    } else {
      updateTask({
        status: 'failed',
        error: `HandBrakeCLI exited with code ${code}`,
      });
    }
  });

  hb.on('error', (err) => {
    updateTask({ status: 'failed', error: err.message });
  });
}

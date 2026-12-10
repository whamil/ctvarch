import { NextRequest, NextResponse } from 'next/server';
import { existsSync, createReadStream, statSync } from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const TRANSCODE_DIR = path.join(process.cwd(), 'upload', 'transcoded');

export async function GET(request: NextRequest) {
  const taskId = request.nextUrl.searchParams.get('taskId');
  if (!taskId) {
    return NextResponse.json({ error: 'taskId is required' }, { status: 400 });
  }

  const taskPath = path.join(TRANSCODE_DIR, `${taskId}.json`);
  if (!existsSync(taskPath)) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 });
  }

  const task = JSON.parse(require('fs').readFileSync(taskPath, 'utf-8'));
  const outputPath = task.outputPath;
  if (!outputPath || !existsSync(outputPath)) {
    return NextResponse.json({ error: 'Output file not found' }, { status: 404 });
  }

  const stat = statSync(outputPath);
  const stream = createReadStream(outputPath);
  const filename = path.basename(outputPath);

  return new NextResponse(stream as any, {
    status: 200,
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(stat.size),
    },
  });
}

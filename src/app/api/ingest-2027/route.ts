import { NextResponse } from 'next/server';
import { execSync } from 'child_process';

export async function GET() {
  try {
    const projectPath = process.cwd() + '/projectlist/CTV PROJECT LIST - 2027.xlsx';
    const fs = await import('fs');
    
    if (!fs.existsSync(projectPath)) {
      return NextResponse.json({
        status: 'waiting',
        message: '2027 file not yet available',
        checkedAt: new Date().toISOString(),
      });
    }

    try {
      const output = execSync('npx tsx scripts/ingest-2027-if-available.ts', {
        cwd: process.cwd(),
        encoding: 'utf-8',
        timeout: 120000,
      });
      
      return NextResponse.json({
        status: 'ingested',
        message: '2027 data successfully ingested',
        output: output.split('\n').filter((line: string) => line.trim() !== ''),
        checkedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      return NextResponse.json({
        status: 'error',
        message: 'Ingestion failed',
        error: error.message,
        checkedAt: new Date().toISOString(),
      }, { status: 500 });
    }
  } catch (error: any) {
    return NextResponse.json({
      status: 'error',
      message: 'System error',
      error: error.message,
    }, { status: 500 });
  }
}

export async function POST() {
  return GET();
}

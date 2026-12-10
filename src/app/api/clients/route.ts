import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import path from 'path';
import { readFileSync, existsSync } from 'fs';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const filePath = path.join(process.cwd(), 'projectlist', 'all-projects-by-year.json');
    if (!existsSync(filePath)) {
      return NextResponse.json({ clients: [] });
    }

    const data = JSON.parse(readFileSync(filePath, 'utf-8')) as Record<string, any[]>;
    const clients = new Set<string>();
    for (const year of Object.keys(data)) {
      for (const project of data[year] || []) {
        if (project?.client) clients.add(String(project.client));
      }
    }

    return NextResponse.json({ clients: [...clients].sort((a, b) => a.localeCompare(b)) });
  } catch (error) {
    console.error('Failed to load clients:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

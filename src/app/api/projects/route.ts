import { NextResponse } from 'next/server';
import { writeFileSync, existsSync, readFileSync } from 'fs';
import path from 'path';
import projectsData from '@/../projectlist/all-projects-by-year.json';

const PROJECTS_FILE = path.join(process.cwd(), 'projectlist', 'all-projects-by-year.json');

function readProjectsFile() {
  try {
    if (existsSync(PROJECTS_FILE)) {
      return JSON.parse(readFileSync(PROJECTS_FILE, 'utf-8'));
    }
  } catch (e) {
    console.warn('Failed to read projects file:', e);
  }
  return projectsData;
}

function writeProjectsFile(data: any) {
  writeFileSync(PROJECTS_FILE, JSON.stringify(data, null, 2));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get('year');
  const month = searchParams.get('month');
  const client = searchParams.get('client');
  const quality = searchParams.get('quality');
  const venue = searchParams.get('venue');
  const supplier = searchParams.get('supplier');
  const date = searchParams.get('date');
  const dateRangeStart = searchParams.get('dateRangeStart');
  const dateRangeEnd = searchParams.get('dateRangeEnd');

  let filtered: Record<string, any[]> = projectsData as Record<string, any[]>;

  if (year) {
    const yearStr = String(year);
    if (filtered[yearStr]) {
      filtered = { [yearStr]: filtered[yearStr] };
    } else {
      filtered = {};
    }
  }

  let projects: any[] = [];
  for (const yearKey of Object.keys(filtered)) {
    projects.push(...filtered[yearKey]);
  }

  if (month) {
    const monthUpper = month.toUpperCase();
    const monthMap: Record<string, string[]> = {
      'JANUARY': ['JAN', 'JANUARY'],
      'FEBRUARY': ['FEB', 'FEBRUARY'],
      'MARCH': ['MAR', 'MARCH'],
      'APRIL': ['APR', 'APRIL'],
      'MAY': ['MAY'],
      'JUNE': ['JUN', 'JUNE'],
      'JULY': ['JUL', 'JULY'],
      'AUGUST': ['AUG', 'AUGUST'],
      'SEPTEMBER': ['SEP', 'SEPT', 'SEPTEMBER'],
      'OCTOBER': ['OCT', 'OCTOBER'],
      'NOVEMBER': ['NOV', 'NOVEMBER'],
      'DECEMBER': ['DEC', 'DECEMBER'],
    };
    const monthAliases = monthMap[monthUpper] || [monthUpper];
    projects = projects.filter((p: any) => {
      const projectMonth = (p.month || '').toUpperCase();
      return monthAliases.some((alias) => projectMonth.includes(alias));
    });
  }

  if (client) {
    projects = projects.filter((p: any) =>
      p.client.toLowerCase().includes(client.toLowerCase()) ||
      p.brandProjectCode.toLowerCase().includes(client.toLowerCase())
    );
  }

  if (quality) {
    projects = projects.filter((p: any) =>
      (p.natureOfRequirement || '').toLowerCase().includes(quality.toLowerCase())
    );
  }

  if (venue) {
    projects = projects.filter((p: any) =>
      (p.venue || '').toLowerCase().includes(venue.toLowerCase())
    );
  }

  if (supplier) {
    projects = projects.filter((p: any) =>
      (p.supplier || '').toLowerCase().includes(supplier.toLowerCase())
    );
  }

  if (date) {
    projects = projects.filter((p: any) => (p.date || '') === date);
  }

  if (dateRangeStart || dateRangeEnd) {
    projects = projects.filter((p: any) => {
      const projectDate = p.date || '';
      if (!projectDate) return false;
      if (dateRangeStart && projectDate < dateRangeStart) return false;
      if (dateRangeEnd && projectDate > dateRangeEnd) return false;
      return true;
    });
  }

  const groupedByYear: Record<string, any[]> = {};
  for (const project of projects) {
    const yearKey = project.year || 'Unknown';
    if (!groupedByYear[yearKey]) {
      groupedByYear[yearKey] = [];
    }
    groupedByYear[yearKey].push(project);
  }

  return NextResponse.json({
    projects: groupedByYear,
    total: projects.length,
    years: Object.keys(groupedByYear).sort(),
  });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, client, brandProjectCode, ...rest } = body;

    if (!id) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    const data = readProjectsFile();

    let found = false;
    for (const yearKey of Object.keys(data)) {
      const projectIndex = data[yearKey].findIndex((p: any) => p.id === id);
      if (projectIndex !== -1) {
        data[yearKey][projectIndex] = {
          ...data[yearKey][projectIndex],
          ...(client !== undefined && { client }),
          ...(brandProjectCode !== undefined && { brandProjectCode }),
          ...rest,
        };
        found = true;
        break;
      }
    }

    if (!found) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    writeProjectsFile(data);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to update project:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

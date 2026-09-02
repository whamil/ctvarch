import { NextResponse } from 'next/server';
import projectsData from '@/../projectlist/all-projects-by-year.json';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get('year');
  const month = searchParams.get('month');
  const client = searchParams.get('client');
  const quality = searchParams.get('quality');
  const venue = searchParams.get('venue');
  const supplier = searchParams.get('supplier');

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

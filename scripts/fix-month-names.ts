import path from 'path';
import { readFileSync, writeFileSync } from 'fs';

const dataPath = path.join(process.cwd(), 'projectlist', 'calendar-all-years-combined.json');
const data = JSON.parse(readFileSync(dataPath, 'utf-8'));

const monthMap: Record<string, string> = {
  'JAN': 'JAN',
  'JANUARY': 'JAN',
  'FEB': 'FEB',
  'FEBRUARY': 'FEB',
  'MAR': 'MAR',
  'MARCH': 'MAR',
  'APR': 'APR',
  'APRIL': 'APR',
  'MAY': 'MAY',
  'JUNE': 'JUN',
  'JUN': 'JUN',
  'JULY': 'JUL',
  'JUL': 'JUL',
  'AUG': 'AUG',
  'AUGUST': 'AUG',
  'SEPT': 'SEP',
  'SEPTEMBER': 'SEP',
  'OCT': 'OCT',
  'OCTOBER': 'OCT',
  'NOV': 'NOV',
  'NOVEMBER': 'NOV',
  'DEC': 'DEC',
  'DECEMBER': 'DEC',
};

const fixedData: Record<string, { month: string; year: string; projects: { date: string | null; client: string; brand: string | null }[] }> = {};

for (const [, value] of Object.entries(data)) {
  const monthAbbr = monthMap[(value as any).month.toUpperCase()] || (value as any).month;
  const newKey = `${monthAbbr}-${(value as any).year}`;
  fixedData[newKey] = { ...(value as any), month: monthAbbr };
}

const outputPath = path.join(process.cwd(), 'projectlist', 'calendar-all-years-combined.json');
writeFileSync(outputPath, JSON.stringify(fixedData, null, 2));

console.log('Fixed month names. Total entries:', Object.keys(fixedData).length);

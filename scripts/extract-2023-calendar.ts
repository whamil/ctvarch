import XLSX from 'xlsx';
import path from 'path';
import { writeFileSync, mkdirSync } from 'fs';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2023.xlsx');
const workbook = XLSX.readFile(filePath);

function excelSerialToDate(serial: number): string {
  const date = new Date((serial - 25569) * 86400 * 1000);
  return date.toISOString().split('T')[0];
}

function extractSheetData(sheetName: string) {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

  const dateIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('DATE OF EVENT')));
  const clientIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('CLIENT / CORPORATE NAME ABBREV')));
  const brandIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('BRAND / PROJECT CODE')));

  const dateRow = dateIdx !== -1 ? data[dateIdx] : null;
  const clientRow = clientIdx !== -1 ? data[clientIdx] : null;
  const brandRow = brandIdx !== -1 ? data[brandIdx] : null;

  const projects: { date: string | null; client: string; brand: string | null }[] = [];

  for (let col = 2; col < Math.max(dateRow?.length || 0, clientRow?.length || 0); col++) {
    const dateValue = dateRow?.[col];
    const clientValue = clientRow?.[col];
    const brandValue = brandRow?.[col];

    if (!clientValue || (typeof clientValue === 'string' && clientValue.trim() === '')) {
      continue;
    }

    let dateStr: string | null = null;
    if (typeof dateValue === 'number') {
      dateStr = excelSerialToDate(dateValue);
    } else if (typeof dateValue === 'string' && dateValue.trim() !== '') {
      dateStr = dateValue.trim();
    }

    projects.push({
      date: dateStr,
      client: typeof clientValue === 'string' ? clientValue.trim() : String(clientValue),
      brand: typeof brandValue === 'string' && brandValue.trim() !== '' ? brandValue.trim() : null,
    });
  }

  return projects;
}

const monthData: Record<string, { month: string; year: string; projects: { date: string | null; client: string; brand: string | null }[] }> = {};

for (const sheetName of workbook.SheetNames) {
  if (sheetName === '__Sheet_Director_Configuration') continue;
  const projects = extractSheetData(sheetName);
  if (projects.length > 0) {
    const parts = sheetName.split(' ');
    const month = parts[0] || sheetName;
    const year = parts[1] || '2023';
    monthData[month] = { month, year, projects };
  }
}

const outputDir = path.join(process.cwd(), 'projectlist');
mkdirSync(outputDir, { recursive: true });
const outputPath = path.join(outputDir, 'calendar-2023.json');
writeFileSync(outputPath, JSON.stringify(monthData, null, 2));

console.log('=== 2023 CALENDAR DATA ===\n');
Object.entries(monthData).forEach(([key, data]) => {
  console.log(`${key} ${data.year}: ${data.projects.length} projects`);
  if (data.projects.length > 0) {
    console.log(`  First: ${data.projects[0].date} | ${data.projects[0].client} | ${data.projects[0].brand}`);
  }
});
console.log(`\nSaved to: ${outputPath}`);
console.log(`Total months: ${Object.keys(monthData).length}`);
console.log(`Total projects: ${Object.values(monthData).reduce((sum, m) => sum + m.projects.length, 0)}`);

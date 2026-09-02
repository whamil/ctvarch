import XLSX from 'xlsx';
import path from 'path';
import { writeFileSync, mkdirSync, existsSync } from 'fs';

const files = [
  { year: '2022', path: path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2022.xlsx') },
  { year: '2023', path: path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2023.xlsx') },
  { year: '2024', path: path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2024.xlsx') },
  { year: '2025', path: path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2025.xlsx') },
  { year: '2026', path: path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2026.xlsx') },
];

const optionalFiles = [
  { year: '2027', path: path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2027.xlsx') },
];

function excelSerialToDate(serial: number): string {
  const date = new Date((serial - 25569) * 86400 * 1000);
  return date.toISOString().split('T')[0];
}

function extractSheetData(workbook: XLSX.WorkBook, sheetName: string) {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

  const dateIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('DATE OF EVENT')));
  const clientIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('CLIENT / CORPORATE NAME ABBREV')));
  const brandIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('BRAND / PROJECT CODE')));
  const venueIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('VENUE (FOR LIVE OR HYBRID)')));
  const timeIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('TIME OF EVENT')));

  const dateRow = dateIdx !== -1 ? data[dateIdx] : null;
  const clientRow = clientIdx !== -1 ? data[clientIdx] : null;
  const brandRow = brandIdx !== -1 ? data[brandIdx] : null;
  const venueRow = venueIdx !== -1 ? data[venueIdx] : null;
  const timeRow = timeIdx !== -1 ? data[timeIdx] : null;

  const projects: { date: string | null; client: string; brand: string | null; venue: string | null; timeOfEvent: string | null }[] = [];

  for (let col = 2; col < Math.max(dateRow?.length || 0, clientRow?.length || 0); col++) {
    const dateValue = dateRow?.[col];
    const clientValue = clientRow?.[col];
    const brandValue = brandRow?.[col];
    const venueValue = venueRow?.[col];
    const timeValue = timeRow?.[col];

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
      venue: typeof venueValue === 'string' && venueValue.trim() !== '' ? venueValue.trim() : null,
      timeOfEvent: typeof timeValue === 'string' && timeValue.trim() !== '' ? timeValue.trim() : null,
    });
  }

  return projects;
}

const allData: Record<string, { month: string; year: string; projects: { date: string | null; client: string; brand: string | null; venue: string | null; timeOfEvent: string | null }[] }> = {};

for (const file of files) {
  const workbook = XLSX.readFile(file.path);
  for (const sheetName of workbook.SheetNames) {
    if (sheetName === '__Sheet_Director_Configuration') continue;
    const projects = extractSheetData(workbook, sheetName);
    if (projects.length > 0) {
      const parts = sheetName.split(' ');
      const month = parts[0] || sheetName;
      const year = parts[1] || file.year;
      allData[`${month}-${year}`] = { month, year, projects };
    }
  }
}

for (const file of optionalFiles) {
  if (!existsSync(file.path)) {
    console.log(`[SKIP] Optional file not found: ${file.path}`);
    continue;
  }
  const workbook = XLSX.readFile(file.path);
  for (const sheetName of workbook.SheetNames) {
    if (sheetName === '__Sheet_Director_Configuration') continue;
    const projects = extractSheetData(workbook, sheetName);
    if (projects.length > 0) {
      const parts = sheetName.split(' ');
      const month = parts[0] || sheetName;
      const year = parts[1] || file.year;
      allData[`${month}-${year}`] = { month, year, projects };
      console.log(`[INGESTED] ${file.year}: ${projects.length} projects from ${sheetName}`);
    }
  }
}

const outputDir = path.join(process.cwd(), 'projectlist');
mkdirSync(outputDir, { recursive: true });
const outputPath = path.join(outputDir, 'calendar-all-years-combined.json');
writeFileSync(outputPath, JSON.stringify(allData, null, 2));

console.log('=== ALL YEARS COMBINED (2022-2026) ===\n');
Object.entries(allData)
  .sort((a, b) => a[0].localeCompare(b[0]))
  .forEach(([, data]) => {
    console.log(`${data.month} ${data.year}: ${data.projects.length} projects`);
  });
console.log(`\nSaved to: ${outputPath}`);
console.log(`Total entries: ${Object.keys(allData).length}`);
console.log(`Total projects: ${Object.values(allData).reduce((sum, m) => sum + m.projects.length, 0)}`);

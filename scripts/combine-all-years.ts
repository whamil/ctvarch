import XLSX from 'xlsx';
import path from 'path';
import { writeFileSync, mkdirSync } from 'fs';

const filePath2022 = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2022.xlsx');
const filePath2023 = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2023.xlsx');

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

const workbook2022 = XLSX.readFile(filePath2022);
const workbook2023 = XLSX.readFile(filePath2023);

const allData: Record<string, { month: string; year: string; projects: { date: string | null; client: string; brand: string | null }[] }> = {};

for (const sheetName of workbook2022.SheetNames) {
  if (sheetName === '__Sheet_Director_Configuration') continue;
  const projects = extractSheetData(workbook2022, sheetName);
  if (projects.length > 0) {
    const parts = sheetName.split(' ');
    const month = parts[0] || sheetName;
    const year = parts[1] || '2022';
    allData[`${month}-${year}`] = { month, year, projects };
  }
}

for (const sheetName of workbook2023.SheetNames) {
  if (sheetName === '__Sheet_Director_Configuration') continue;
  const projects = extractSheetData(workbook2023, sheetName);
  if (projects.length > 0) {
    const parts = sheetName.split(' ');
    const month = parts[0] || sheetName;
    const year = parts[1] || '2023';
    allData[`${month}-${year}`] = { month, year, projects };
  }
}

const outputDir = path.join(process.cwd(), 'projectlist');
mkdirSync(outputDir, { recursive: true });
const outputPath = path.join(outputDir, 'calendar-all-years.json');
writeFileSync(outputPath, JSON.stringify(allData, null, 2));

console.log('=== ALL YEARS COMBINED ===\n');
Object.entries(allData).forEach(([, data]) => {
  console.log(`${data.month} ${data.year}: ${data.projects.length} projects`);
});
console.log(`\nSaved to: ${outputPath}`);
console.log(`Total entries: ${Object.keys(allData).length}`);
console.log(`Total projects: ${Object.values(allData).reduce((sum, m) => sum + m.projects.length, 0)}`);

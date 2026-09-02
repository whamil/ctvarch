import XLSX from 'xlsx';
import path from 'path';
import { writeFileSync, mkdirSync } from 'fs';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2022.xlsx');
const workbook = XLSX.readFile(filePath);

function excelSerialToDate(serial: number): string {
  const date = new Date((serial - 25569) * 86400 * 1000);
  return date.toISOString().split('T')[0];
}

function extractSheetData(sheetName: string) {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

  // Find header row
  let headerRowIndex = -1;
  for (let i = 0; i < Math.min(10, data.length); i++) {
    const row = data[i];
    if (row && row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('DATE OF EVENT'))) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) return [];

  const dateRow = data[headerRowIndex + 1];
  const clientRow = data[headerRowIndex + 2];
  const brandRow = data[headerRowIndex + 3];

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
    const year = parts[1] || '2022';
    monthData[month] = { month, year, projects };
  }
}

const outputDir = path.join(process.cwd(), 'projectlist');
mkdirSync(outputDir, { recursive: true });

const outputPath = path.join(outputDir, 'all-months-data.json');
writeFileSync(outputPath, JSON.stringify(monthData, null, 2));

console.log('=== MONTHS EXTRACTED ===\n');
Object.entries(monthData).forEach(([key, data]) => {
  console.log(`${key} ${data.year}: ${data.projects.length} projects`);
});

console.log(`\nSaved to: ${outputPath}`);
console.log(`Total months: ${Object.keys(monthData).length}`);

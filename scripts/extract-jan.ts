import XLSX from 'xlsx';
import path from 'path';
import { writeFileSync } from 'fs';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2022.xlsx');
const workbook = XLSX.readFile(filePath);
const sheet = workbook.Sheets['JAN 2022'];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

function excelSerialToDate(serial: number): string {
  const date = new Date((serial - 25569) * 86400 * 1000);
  return date.toISOString().split('T')[0];
}

// Find header row
let headerRowIndex = -1;
for (let i = 0; i < Math.min(10, data.length); i++) {
  const row = data[i];
  if (row && row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('DATE OF EVENT'))) {
    headerRowIndex = i;
    break;
  }
}

if (headerRowIndex === -1) {
  console.error('Header not found');
  process.exit(1);
}

const dateRow = data[headerRowIndex + 1];
const clientRow = data[headerRowIndex + 2];

const janProjects: { date: string | null; client: string }[] = [];

for (let col = 2; col < Math.max(dateRow?.length || 0, clientRow?.length || 0); col++) {
  const dateValue = dateRow?.[col];
  const clientValue = clientRow?.[col];

  if (!clientValue || (typeof clientValue === 'string' && clientValue.trim() === '')) {
    continue;
  }

  let dateStr: string | null = null;
  if (typeof dateValue === 'number') {
    dateStr = excelSerialToDate(dateValue);
  } else if (typeof dateValue === 'string' && dateValue.trim() !== '') {
    dateStr = dateValue.trim();
  }

  janProjects.push({
    date: dateStr,
    client: typeof clientValue === 'string' ? clientValue.trim() : String(clientValue),
  });
}

const outputPath = path.join(process.cwd(), 'projectlist', 'jan-2022-projects.json');
writeFileSync(outputPath, JSON.stringify(janProjects, null, 2));

console.log(`Extracted ${janProjects.length} projects from JAN 2022`);
console.log('\nSample:');
janProjects.slice(0, 5).forEach(p => console.log(`  ${p.date} | ${p.client}`));
console.log(`\nSaved to: ${outputPath}`);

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

// Row indices (0-based)
// Row 4 (index 3): BACKGROUND
// Row 5 (index 4): DATE OF EVENT
// Row 6 (index 5): CLIENT / CORPORATE NAME ABBREV
// Row 7 (index 6): BRAND / PROJECT CODE

const dateRow = data[4];   // DATE OF EVENT row
const clientRow = data[5]; // CLIENT row
const brandRow = data[6];  // BRAND/PROJECT CODE row

const janProjects: { date: string | null; client: string; brand: string }[] = [];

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

  janProjects.push({
    date: dateStr,
    client: typeof clientValue === 'string' ? clientValue.trim() : String(clientValue),
    brand: typeof brandValue === 'string' ? brandValue.trim() : String(brandValue || ''),
  });
}

const outputPath = path.join(process.cwd(), 'projectlist', 'jan-2022-projects.json');
writeFileSync(outputPath, JSON.stringify(janProjects, null, 2));

console.log(`Extracted ${janProjects.length} projects from JAN 2022\n`);
janProjects.forEach(p => {
  console.log(`${p.date || 'TBC'} | ${p.client}${p.brand ? ` | ${p.brand}` : ''}`);
});
console.log(`\nSaved to: ${outputPath}`);

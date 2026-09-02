import XLSX from 'xlsx';
import path from 'path';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2022.xlsx');
const workbook = XLSX.readFile(filePath);

// Detailed inspection of JAN sheet
const sheet = workbook.Sheets['JAN 2022'];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

console.log('=== DETAILED JAN 2022 INSPECTION ===');
console.log(`Total rows: ${data.length}\n`);

// Show first 15 rows in detail
for (let i = 0; i < Math.min(15, data.length); i++) {
  const row = data[i];
  const nonEmpty = row.filter(cell => cell !== '' && cell !== null && cell !== undefined);
  if (nonEmpty.length > 0) {
    console.log(`Row ${i + 1}:`, JSON.stringify(row.slice(0, 20)));
  }
}

console.log('\n=== LOOKING FOR DESCRIPTION ROWS ===');
// Check rows 7-15 for any description-like content
for (let i = 6; i < Math.min(15, data.length); i++) {
  const row = data[i];
  const nonEmpty = row.filter(cell => cell !== '' && cell !== null && cell !== undefined);
  if (nonEmpty.length > 0) {
    console.log(`Row ${i + 1}:`, JSON.stringify(row.slice(0, 15)));
  }
}

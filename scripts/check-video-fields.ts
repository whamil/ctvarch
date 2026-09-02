import XLSX from 'xlsx';
import path from 'path';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2024.xlsx');
const workbook = XLSX.readFile(filePath);

const sheet = workbook.Sheets['JAN 2024'];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

console.log('=== CHECKING FOR VIDEO/MEDIA FIELDS ===\n');

for (let i = 0; i < Math.min(30, data.length); i++) {
  const row = data[i];
  const firstCell = row[0] || '';
  if (typeof firstCell === 'string' && firstCell.trim() !== '') {
    const upper = firstCell.toUpperCase();
    if (upper.includes('VIDEO') || upper.includes('STREAM') || upper.includes('URL') || upper.includes('LINK') || upper.includes('MEDIA') || upper.includes('FILE')) {
      console.log(`Row ${i + 1}: ${firstCell}`);
      console.log(`  Values: ${row.slice(1, 5).join(' | ')}`);
    }
  }
}

console.log('\n=== ALL UNIQUE ROW LABELS (first 50 rows) ===');
for (let i = 0; i < Math.min(50, data.length); i++) {
  const row = data[i];
  const firstCell = row[0] || '';
  if (typeof firstCell === 'string' && firstCell.trim() !== '') {
    console.log(`Row ${i + 1}: ${firstCell}`);
  }
}

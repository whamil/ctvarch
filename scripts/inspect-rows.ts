import XLSX from 'xlsx';
import path from 'path';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2022.xlsx');
const workbook = XLSX.readFile(filePath);

const sheet = workbook.Sheets['JAN 2022'];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

console.log('=== CHECKING ROWS 14-30 FOR MORE FIELDS ===');
for (let i = 13; i < Math.min(30, data.length); i++) {
  const row = data[i];
  const nonEmpty = row.filter(cell => cell !== '' && cell !== null && cell !== undefined);
  if (nonEmpty.length > 0) {
    console.log(`Row ${i + 1}:`, JSON.stringify(row.slice(0, 20)));
  }
}

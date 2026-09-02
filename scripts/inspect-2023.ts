import XLSX from 'xlsx';
import path from 'path';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2023.xlsx');
const workbook = XLSX.readFile(filePath);

console.log('Sheets:', workbook.SheetNames);

for (const sheetName of workbook.SheetNames) {
  if (sheetName === '__Sheet_Director_Configuration') continue;
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];
  console.log(`\n=== ${sheetName} ===`);
  console.log(`Rows: ${data.length}`);
  if (data.length > 0) console.log('First row:', JSON.stringify(data[0].slice(0, 8)));
  if (data.length > 1) console.log('Second row:', JSON.stringify(data[1].slice(0, 8)));
  if (data.length > 2) console.log('Third row:', JSON.stringify(data[2].slice(0, 8)));
  if (data.length > 3) console.log('Fourth row:', JSON.stringify(data[3].slice(0, 8)));
  if (data.length > 4) console.log('Fifth row:', JSON.stringify(data[4].slice(0, 8)));
}

import XLSX from 'xlsx';
import path from 'path';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2026.xlsx');
const workbook = XLSX.readFile(filePath);

console.log('2026 Sheets:', workbook.SheetNames);

for (const sheetName of workbook.SheetNames) {
  if (sheetName === '__Sheet_Director_Configuration') continue;
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];
  
  const clientIdx = data.findIndex(row => row.some(cell => typeof cell === 'string' && cell.toUpperCase().includes('CLIENT / CORPORATE NAME ABBREV')));
  const clientRow = clientIdx !== -1 ? data[clientIdx] : null;
  
  const projectCount = clientRow ? clientRow.filter(c => c && typeof c === 'string' && c.trim() !== '').length - 1 : 0;
  
  console.log(`${sheetName}: ${projectCount} projects (${data.length} rows)`);
}

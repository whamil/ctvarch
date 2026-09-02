import XLSX from 'xlsx';
import path from 'path';
import { readFileSync } from 'fs';

const templatePath = path.join(process.cwd(), 'projectlist', '2023-calendar-template-mapping.json');
const template = JSON.parse(readFileSync(templatePath, 'utf-8'));

function shiftDateTo2023(dateValue: any): any {
  if (!dateValue) return dateValue;

  if (typeof dateValue === 'number') {
    const originalDate = new Date((dateValue - 25569) * 86400 * 1000);
    const month = originalDate.getMonth();
    const day = originalDate.getDate();
    const targetDate = new Date(2023, month, day);
    return (targetDate.getTime() / 86400000) + 25569;
  }

  if (typeof dateValue === 'string') {
    let cleaned = dateValue.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
      const parts = cleaned.split('-');
      return `2023-${parts[1]}-${parts[2]}`;
    }
    const yearMatch = cleaned.match(/2022/);
    if (yearMatch) {
      return cleaned.replace(/2022/g, '2023');
    }
    return cleaned;
  }

  return dateValue;
}

const workbook = XLSX.utils.book_new();

for (const monthData of template) {
  const sheetName = monthData.newSheet;
  const ws = XLSX.utils.aoa_to_sheet([
    ['BACKGROUND'],
    [],
    ['DATE OF EVENT', ...monthData.sampleData.dateRow.slice(1).map(shiftDateTo2023)],
    ['CLIENT / CORPORATE NAME ABBREV', ...monthData.sampleData.clientRow.slice(1)],
    ['BRAND / PROJECT CODE', ...monthData.sampleData.brandRow.slice(1)],
  ]);
  XLSX.utils.book_append_sheet(workbook, ws, sheetName);
}

const outputPath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2023-TEMPLATE.xlsx');
XLSX.writeFile(workbook, outputPath);
console.log('Created 2023 template: ' + outputPath);

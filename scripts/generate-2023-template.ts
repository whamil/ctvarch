import XLSX from 'xlsx';
import path from 'path';
import { writeFileSync, mkdirSync } from 'fs';

const filePath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2022.xlsx');
const workbook = XLSX.readFile(filePath);

interface MonthTemplate {
  sheetName: string;
  month: string;
  year: string;
  headers: string[];
  dateRow: any[];
  clientRow: any[];
  brandRow: any[];
  fieldRows: Record<string, any[]>;
}

function analyzeSheetStructure(sheetName: string): MonthTemplate | null {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];

  const headers: string[] = [];
  const dateRow: any[] = [];
  const clientRow: any[] = [];
  const brandRow: any[] = [];
  const fieldRows: Record<string, any[]> = {};

  let currentSection = 'header';
  let currentField = '';

  for (let i = 0; i < Math.min(50, data.length); i++) {
    const row = data[i];
    const firstCell = row[0] || '';

    if (typeof firstCell === 'string') {
      const upper = firstCell.toUpperCase();

      if (upper.includes('BACKGROUND')) {
        currentSection = 'background';
        headers.push(firstCell);
      } else if (upper.includes('DATE OF EVENT')) {
        currentSection = 'fields';
        currentField = 'date';
        dateRow.push(...row);
        headers.push(firstCell);
      } else if (upper.includes('CLIENT / CORPORATE NAME')) {
        currentSection = 'fields';
        currentField = 'client';
        clientRow.push(...row);
        headers.push(firstCell);
      } else if (upper.includes('BRAND / PROJECT CODE')) {
        currentSection = 'fields';
        currentField = 'brand';
        brandRow.push(...row);
        headers.push(firstCell);
      } else if (upper.includes('CREATIVE DEVELOPMENT')) {
        currentSection = 'creative';
        headers.push(firstCell);
      } else if (upper.includes('PROJECT MANAGEMENT')) {
        currentSection = 'project-management';
        headers.push(firstCell);
      } else if (upper.includes('EVENT PRODUCTION')) {
        currentSection = 'event-production';
        headers.push(firstCell);
      } else if (upper.includes('DESCRIPTION')) {
        currentSection = 'description';
        headers.push(firstCell);
      } else if (currentSection === 'creative' || currentSection === 'project-management' || currentSection === 'event-production') {
        if (firstCell.trim() !== '') {
          currentField = firstCell;
          fieldRows[currentField] = row.slice(1);
        }
      }
    }
  }

  const parts = sheetName.split(' ');
  const month = parts[0] || sheetName;
  const year = parts[1] || '2022';

  return {
    sheetName,
    month,
    year,
    headers,
    dateRow,
    clientRow,
    brandRow,
    fieldRows,
  };
}

function generate2023Template(): any[] {
  const templates: any[] = [];

  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUNE', 'JULY', 'AUG', 'SEPT', 'OCT', 'NOV', 'DEC'];

  for (const monthName of monthNames) {
    const template = analyzeSheetStructure(`${monthName} 2022`);
    if (!template) continue;

    templates.push({
      originalSheet: `${monthName} 2022`,
      newSheet: `${monthName} 2023`,
      month: monthName,
      year: '2023',
      structure: {
        headerRows: template.headers.length,
        dateRowOffset: template.dateRow.length > 0 ? 2 : 0,
        clientRowOffset: template.clientRow.length > 0 ? 3 : 0,
        brandRowOffset: template.brandRow.length > 0 ? 4 : 0,
        fieldSections: Object.keys(template.fieldRows),
      },
      sampleData: {
        dateRow: template.dateRow.slice(0, 5),
        clientRow: template.clientRow.slice(0, 5),
        brandRow: template.brandRow.slice(0, 5),
      },
      mapping: {
        yearShift: 1,
        dateAdjustment: 'same-day-next-year',
        leapYearHandling: 'FEB 2023 has 28 days (2022 had 28 days too)',
      }
    });
  }

  return templates;
}

const templates = generate2023Template();
const outputDir = path.join(process.cwd(), 'projectlist');
mkdirSync(outputDir, { recursive: true });
const outputPath = path.join(outputDir, '2023-calendar-template-mapping.json');
writeFileSync(outputPath, JSON.stringify(templates, null, 2));

console.log('=== 2023 CALENDAR TEMPLATE MAPPING ===\n');
templates.forEach(t => {
  console.log(`${t.originalSheet} → ${t.newSheet}`);
  console.log(`  Structure: ${t.structure.headerRows} header rows, ${t.structure.fieldSections.length} field sections`);
  console.log(`  Sample date row: ${JSON.stringify(t.sampleData.dateRow)}`);
  console.log(`  Sample client row: ${JSON.stringify(t.sampleData.clientRow)}`);
  console.log('');
});

console.log(`Saved to: ${outputPath}`);
console.log(`Total month templates: ${templates.length}`);

// Also generate a Python/Node script that can create the actual 2023 Excel file
const scriptContent = `#!/usr/bin/env node
/**
 * Auto-generated script to create 2023 calendar template from 2022 structure
 * Run: npx tsx scripts/create-2023-template.ts
 */

import XLSX from 'xlsx';
import path from 'path';
import { writeFileSync } from 'fs';

const templatePath = path.join(process.cwd(), 'projectlist', '2023-calendar-template-mapping.json');
const template = JSON.parse(readFileSync(templatePath, 'utf-8'));

const workbook = XLSX.utils.book_new();

for (const monthData of template) {
  const sheetName = monthData.newSheet;
  const ws = XLSX.utils.aoa_to_sheet([
    ['BACKGROUND'],
    [],
    ['DATE OF EVENT', ...monthData.sampleData.dateRow.slice(1)],
    ['CLIENT / CORPORATE NAME ABBREV', ...monthData.sampleData.clientRow.slice(1)],
    ['BRAND / PROJECT CODE', ...monthData.sampleData.brandRow.slice(1)],
  ]);
  XLSX.utils.book_append_sheet(workbook, ws, sheetName);
}

const outputPath = path.join(process.cwd(), 'projectlist', 'CTV PROJECT LIST - 2023.xlsx');
XLSX.writeFile(workbook, outputPath);
console.log('Created: ' + outputPath);
`;

const scriptPath = path.join(outputDir, 'create-2023-template.ts');
writeFileSync(scriptPath, scriptContent);

console.log(`\nAlso generated: ${scriptPath}`);

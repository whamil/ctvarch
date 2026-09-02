const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const MONTH_NAME_TO_INDEX: Record<string, number> = {
  january: 0,
  jan: 0,
  february: 1,
  feb: 1,
  march: 2,
  mar: 2,
  april: 3,
  apr: 3,
  may: 4,
  june: 5,
  jun: 5,
  july: 6,
  jul: 6,
  august: 7,
  aug: 7,
  september: 8,
  sept: 8,
  sep: 8,
  october: 9,
  oct: 9,
  november: 10,
  nov: 10,
  december: 11,
  dec: 11,
};

function parseDate(input?: string | null): Date | null {
  if (!input || !input.trim()) return null;
  const s = input.trim();

  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }

  const named = s.match(/([a-zA-Z]+)\s+(\d{1,2})\s*,?\s*(\d{4})/);
  if (named) {
    const idx = MONTH_NAME_TO_INDEX[named[1].toLowerCase()];
    if (idx !== undefined) {
      return new Date(Number(named[3]), idx, Number(named[2]));
    }
  }

  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Formats a date string as "MAR 03 2026". Returns "TBC" when unparseable. */
export function formatDate(input?: string | null): string {
  const d = parseDate(input);
  if (!d) return 'TBC';
  const mon = MONTH_ABBR[d.getMonth()];
  const day = String(d.getDate()).padStart(2, '0');
  const yr = d.getFullYear();
  return `${mon} ${day} ${yr}`;
}

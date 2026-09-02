import { NextResponse } from 'next/server';
import calendarData from '@/../projectlist/calendar-all-years-combined.json';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get('year') || '2026';

  const months = Object.entries(calendarData)
    .map(([, value]) => ({
      ...value,
      month: value.month,
    }))
    .filter((m: any) => m.year === year)
    .sort((a: any, b: any) => {
      const monthOrder = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      return monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month);
    });

  return NextResponse.json({ months, year });
}

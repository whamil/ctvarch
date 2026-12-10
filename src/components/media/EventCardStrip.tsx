'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useRouter } from 'next/navigation';
import ProjectListModal from './ProjectListModal';

interface ProjectCard {
  date: string | null;
  client: string;
  brand: string | null;
  venue: string | null;
  timeOfEvent: string | null;
}

interface MonthData {
  month: string;
  year: string;
  projects: ProjectCard[];
}

const YEARS = ['2027', '2026', '2025', '2024', '2023', '2022'];

const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function getCurrentMonthKey(): string {
  const now = new Date();
  const monthAbbr = MONTH_ABBR[now.getMonth()];
  return `${monthAbbr}-${now.getFullYear()}`;
}

export default function EventCardStrip() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [months, setMonths] = useState<MonthData[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndices, setCurrentIndices] = useState<Record<string, number>>({});
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [selectedMonth, setSelectedMonth] = useState<MonthData | null>(null);
  const [highlightedKey, setHighlightedKey] = useState<string | null>(null);
  const [showCalendar, setShowCalendar] = useState(true);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processedFocusRef = useRef(false);
  const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const focus = searchParams.get('focus');
    if (focus === 'upcoming' && !processedFocusRef.current) {
      processedFocusRef.current = true;
      const currentKey = getCurrentMonthKey();
      const currentYear = currentKey.split('-')[1];
      if (currentYear !== selectedYear) {
        setSelectedYear(currentYear);
      }
      setHighlightedKey(currentKey);
      const params = new URLSearchParams(searchParams.toString());
      params.delete('focus');
      const newUrl = params.toString() ? `/dashboard?${params.toString()}` : '/dashboard';
      router.replace(newUrl, { scroll: false });
    }
  }, [searchParams, router, selectedYear]);

  useEffect(() => {
    if (highlightedKey) {
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedKey(null);
      }, 3000);
    }
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, [highlightedKey]);

  useEffect(() => {
    if (!showCalendar) return;

    const ACTIVITY_EVENTS = [
      'scroll',
      'wheel',
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'touchmove',
      'pointerdown',
      'pointermove',
    ];

    const scheduleHide = () => {
      if (autoHideTimerRef.current) {
        clearTimeout(autoHideTimerRef.current);
      }
      autoHideTimerRef.current = setTimeout(() => {
        setShowCalendar(false);
      }, 8000);
    };

    const handleActivity = () => {
      scheduleHide();
    };

    scheduleHide();
    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, handleActivity, { passive: true })
    );

    return () => {
      if (autoHideTimerRef.current) {
        clearTimeout(autoHideTimerRef.current);
      }
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, handleActivity));
    };
  }, [showCalendar]);

  useEffect(() => {
    if (!highlightedKey || months.length === 0) return;
    const card = document.querySelector(`[data-month-key="${highlightedKey}"]`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [highlightedKey, months]);

  useEffect(() => {
    async function loadMonths() {
      try {
        const res = await fetch(`/api/projects-calendar?year=${selectedYear}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setMonths(data.months || []);
        } else {
          setMonths([]);
        }
      } catch {
        setMonths([]);
      } finally {
        setLoading(false);
      }
    }
    loadMonths();
  }, [selectedYear]);

  useEffect(() => {
    if (months.length === 0) return;
    const timers: NodeJS.Timeout[] = [];

    months.forEach((monthData) => {
      if (monthData.projects.length <= 1) return;
      const timer = setInterval(() => {
        setCurrentIndices(prev => ({
          ...prev,
          [`${monthData.month}-${monthData.year}`]: ((prev[`${monthData.month}-${monthData.year}`] || 0) + 1) % monthData.projects.length,
        }));
      }, 4000);
      timers.push(timer);
    });

    return () => timers.forEach(clearInterval);
  }, [months]);

  const getDay = (date: string | null) => {
    if (!date) return '--';
    const parts = date.split('-');
    return parts[2] || date;
  };

  const handleCardClick = useCallback((monthData: MonthData) => {
    const dates = monthData.projects.map(p => p.date).filter(Boolean) as string[];
    if (dates.length > 0) {
      const sortedDates = [...dates].sort();
      const minDate = sortedDates[0];
      const maxDate = sortedDates[sortedDates.length - 1];

      const params = new URLSearchParams(window.location.search);
      if (minDate === maxDate) {
        params.set('date', minDate);
        params.delete('dateRangeStart');
        params.delete('dateRangeEnd');
      } else {
        params.set('dateRangeStart', minDate);
        params.set('dateRangeEnd', maxDate);
        params.delete('date');
      }
      const newUrl = params.toString() ? `/dashboard?${params.toString()}` : '/dashboard';
      router.push(newUrl, { scroll: false });
    }
    setSelectedMonth(monthData);
  }, [router]);

  return (
    <section className="mb-stack-lg" aria-labelledby="latest-events-heading">
      <div className="flex justify-between items-end mb-4 border-b border-outline-variant pb-2">
        <div className="flex items-center gap-3">
          <h2 id="latest-events-heading" className="font-headline-sm text-headline-sm text-primary uppercase">
            Project List
          </h2>
          <label htmlFor="year-select" className="sr-only">Select year</label>
          <select
            id="year-select"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant text-primary font-label-caps text-label-caps px-3 py-1.5 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            {YEARS.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        <div>
          <button
            onClick={() => setShowCalendar(prev => !prev)}
            className="bg-surface-container-lowest border border-outline-variant text-primary font-label-caps text-label-caps px-3 py-1.5 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer hover:bg-surface-container-low transition-colors"
            aria-pressed={showCalendar}
          >
            {showCalendar ? 'Hide Calendar' : 'Show Calendar'}
          </button>
        </div>
      </div>
      {showCalendar && (
        <>
          {loading ? (
            <p className="font-label-caps text-label-caps text-on-surface-variant">[LOADING...]</p>
          ) : months.length === 0 ? (
            <p className="font-body-sm text-body-sm text-on-surface-variant">No projects found.</p>
          ) : (
            <div className="relative">
              <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-4 -mx-container-padding px-container-padding scroll-smooth snap-x snap-mandatory">
                {months.map((monthData) => {
                  const currentIndex = currentIndices[`${monthData.month}-${monthData.year}`] || 0;
                  const project = monthData.projects[currentIndex];
                  const monthKey = `${monthData.month}-${monthData.year}`;
                  const isHighlighted = highlightedKey === monthKey;

                  return (
                    <div
                      key={monthKey}
                      data-month-key={monthKey}
                      onClick={() => handleCardClick(monthData)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardClick(monthData);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`View ${monthData.month} ${monthData.year} projects`}
                      className={`flex-shrink-0 w-80 bg-surface-container-lowest border rounded-lg snap-start cursor-pointer transition-all ${
                        isHighlighted
                          ? 'border-red-500 ring-2 ring-red-500'
                          : 'border-outline-variant hover:border-primary hover:shadow-[0px_4px_12px_rgba(15,23,42,0.08)]'
                      }`}
                    >
                      <div className="p-4 flex items-start justify-between">
                        <div>
                          <div className="font-label-caps text-label-caps text-primary font-bold">{monthData.month}</div>
                          <div className="font-label-caps text-label-caps text-on-surface-variant">{monthData.year}</div>
                        </div>
                        <div className="text-label-caps font-label-caps px-2 py-1 rounded-sm border border-outline-variant text-on-surface-variant">
                          {monthData.projects.length}
                        </div>
                      </div>
                      <div className="px-4 pb-4">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${monthData.month}-${monthData.year}-date-${currentIndex}`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            className="mb-1"
                          >
                            <span className="font-date-display text-date-display text-primary">
                              {getDay(project?.date)}
                            </span>
                          </motion.div>
                        </AnimatePresence>
                        <div className="relative overflow-hidden">
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={`${monthData.month}-${monthData.year}-content-${currentIndex}`}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.3 }}
                            >
                              <div className="font-body-sm text-body-sm font-bold text-primary truncate">
                                {project?.client}
                              </div>
                              <div className="font-body-sm text-body-sm text-on-surface-variant truncate mt-1">
                                {project?.brand || ''}
                              </div>
                            </motion.div>
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-surface-container-lowest to-transparent" aria-hidden="true" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface-container-lowest to-transparent" aria-hidden="true" />
            </div>
          )}
        </>
      )}

      <ProjectListModal
        monthData={selectedMonth}
        onClose={() => setSelectedMonth(null)}
      />
    </section>
  );
}

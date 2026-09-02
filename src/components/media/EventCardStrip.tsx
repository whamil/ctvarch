'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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

export default function EventCardStrip() {
  const [months, setMonths] = useState<MonthData[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndices, setCurrentIndices] = useState<Record<string, number>>({});
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [selectedMonth, setSelectedMonth] = useState<MonthData | null>(null);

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

  return (
    <section className="mb-stack-lg" aria-labelledby="latest-events-heading">
      <div className="flex justify-between items-end mb-4 border-b border-outline-variant pb-2">
        <h2 id="latest-events-heading" className="font-headline-sm text-headline-sm text-primary uppercase">
          Select year
        </h2>
        <div>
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
      </div>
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

              return (
                <div
                  key={`${monthData.month}-${monthData.year}`}
                  onClick={() => setSelectedMonth(monthData)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMonth(monthData);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`View ${monthData.month} ${monthData.year} projects`}
                  className="flex-shrink-0 w-80 bg-surface-container-lowest border border-outline-variant rounded-lg snap-start cursor-pointer hover:border-primary hover:shadow-[0px_4px_12px_rgba(15,23,42,0.08)] transition-all"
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

      <ProjectListModal
        monthData={selectedMonth}
        onClose={() => setSelectedMonth(null)}
      />
    </section>
  );
}

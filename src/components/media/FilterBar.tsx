'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '@/components/ui/Icon';

const FILTERS = ['Year', 'Month', 'Quality', 'Venue', 'Supplier', 'Client'];

const OPTIONS: Record<string, string[]> = {
  Year: ['2027', '2026', '2025', '2024', '2023', '2022'],
  Month: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  Quality: ['Event', 'Virtual', 'Hybrid', 'F2F', 'Online', 'Webinar', 'Live', 'Activation', 'Booth', 'Recording'],
  Venue: ['SMX Convention Center', 'Convention Center', 'Grand Ballroom', 'Main Stage', 'Outdoor', 'Online'],
  Supplier: ['Beatbox', 'Stage Line', 'GMD PRO'],
  Client: [],
};

const dropdownVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: 'easeOut',
    } as const,
  },
  exit: {
    opacity: 0,
    y: 8,
    transition: {
      duration: 0.2,
      ease: 'easeOut',
    } as const,
  },
};

interface FilterBarProps {
  selected?: Record<string, string>;
  onFilterChange?: (filterName: string, value: string) => void;
  onClear?: () => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  clientOptions?: string[];
}

export default function FilterBar({ selected = {}, onFilterChange, onClear, searchQuery = '', onSearchChange, clientOptions = [] }: FilterBarProps) {
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveFilter(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent, filterName: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveFilter(activeFilter === filterName ? null : filterName);
    }
    if (e.key === 'Escape') {
      setActiveFilter(null);
    }
  };

  const handleOptionKeyDown = (e: React.KeyboardEvent, filterName: string, index: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const value = index === -1 ? '' : OPTIONS[filterName]?.[index] ?? '';
      selectOption(filterName, value);
      return;
    }

    const options = filterName === 'Client' ? clientOptions : (OPTIONS[filterName] ?? []);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = index + 1;
      if (options[nextIndex]) {
        const nextEl = (e.target as HTMLElement).parentElement?.children[nextIndex + 1] as HTMLElement | undefined;
        nextEl?.focus();
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (index > 0) {
        const prevEl = (e.target as HTMLElement).parentElement?.children[index - 1] as HTMLElement | undefined;
        prevEl?.focus();
      } else if (index === 0) {
        const anyEl = (e.target as HTMLElement).parentElement?.children[0] as HTMLElement | undefined;
        anyEl?.focus();
      }
      return;
    }

    if (e.key === 'Escape') {
      setActiveFilter(null);
    }
  };

  const selectOption = (filterName: string, value: string) => {
    if (onFilterChange) {
      onFilterChange(filterName, value);
    }
    setActiveFilter(null);
  };

  const activeCount = Object.keys(selected).filter((key) => selected[key]).length;
  const activeFilters = FILTERS.filter((filter) => selected[filter]);

  return (
    <section
      className="mb-stack-lg border-b border-t border-outline-variant py-3 bg-surface-container-lowest sticky top-0 z-40"
      aria-labelledby="filter-bar-heading"
    >
      <h2 id="filter-bar-heading" className="sr-only">
        Filter media
      </h2>
      <div className="flex flex-wrap items-center gap-2 px-2">
        {FILTERS.map((filter) => {
          const isActive = Boolean(selected[filter]);
          const IconChevron = () => (
            <Icon name="keyboard_arrow_down" size={16} className={`transition-transform ${activeFilter === filter ? 'rotate-180' : ''}`} />
          );
          return (
            <div key={filter} className="relative" ref={activeFilter === filter ? dropdownRef : undefined}>
              <button
                onClick={() => setActiveFilter(activeFilter === filter ? null : filter)}
                onKeyDown={(e) => handleKeyDown(e, filter)}
                aria-expanded={activeFilter === filter}
                aria-haspopup="listbox"
                aria-label={`Filter by ${filter}${selected[filter] ? `, selected ${selected[filter]}` : ''}`}
                className={`flex items-center gap-2 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 rounded-full pl-3 pr-2 py-1.5 border transition-colors ${
                  isActive
                    ? 'border-primary bg-surface-container text-primary'
                    : 'border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary'
                }`}
              >
                <span className="font-label-caps text-label-caps font-bold uppercase">{filter}</span>
                {isActive && (
                  <span className="font-body-xs text-body-xs text-primary font-semibold">· {selected[filter]}</span>
                )}
                <IconChevron />
              </button>

              <AnimatePresence>
                {activeFilter === filter && (
                  <motion.ul
                    role="listbox"
                    aria-label={`${filter} options`}
                    className="absolute top-full left-0 mt-2 w-56 bg-surface-container-lowest border border-outline-variant rounded-lg z-50 max-h-72 overflow-y-auto shadow-[0px_8px_24px_rgba(15,23,42,0.12)]"
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    <li
                      role="option"
                      aria-selected={!selected[filter]}
                      tabIndex={0}
                      onClick={() => selectOption(filter, '')}
                      onKeyDown={(e) => handleOptionKeyDown(e, filter, -1)}
                      className={`flex items-center justify-between px-3 py-2 font-body-sm text-body-sm cursor-pointer transition-colors ${
                        !selected[filter]
                          ? 'text-primary font-bold bg-surface-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                      }`}
                    >
                      <span>Any</span>
                      {!selected[filter] && <Icon name="check" size={18} />}
                    </li>
                    {(filter === 'Client' ? clientOptions : OPTIONS[filter])?.map((option, index) => (
                      <li
                        key={option}
                        role="option"
                        aria-selected={selected[filter] === option}
                        tabIndex={0}
                        onClick={() => selectOption(filter, option)}
                        onKeyDown={(e) => handleOptionKeyDown(e, filter, index)}
                        className={`flex items-center justify-between px-3 py-2 font-body-sm text-body-sm cursor-pointer transition-colors ${
                          selected[filter] === option
                            ? 'text-primary font-bold bg-surface-container'
                            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                        }`}
                      >
                        <span className="truncate pr-2">{option}</span>
                        {selected[filter] === option && <Icon name="check" size={18} className="flex-shrink-0" />}
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {onSearchChange && (
          <div className="relative">
            <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
            <input
              type="search"
              placeholder="Search client or project..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9 pr-3 py-1.5 border border-outline-variant rounded-full bg-surface-container-lowest text-body-sm font-body-sm focus:outline-none focus:border-primary w-56"
              aria-label="Search client or project"
            />
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {activeFilters.map((filter) => (
            <button
              key={filter}
              onClick={() => onFilterChange?.(filter, '')}
              className="flex items-center gap-1.5 font-body-xs text-body-xs text-primary bg-surface-container border border-primary/40 rounded-full pl-3 pr-2 py-1 hover:bg-surface-container-low transition-colors"
              aria-label={`Remove ${filter} filter: ${selected[filter]}`}
            >
              <span className="font-bold uppercase">{filter}:</span>
              <span>{selected[filter]}</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          ))}
          {onClear && activeCount > 0 && (
            <button
              onClick={onClear}
              className="font-label-caps text-label-caps text-on-surface-variant hover:text-primary transition-colors"
            >
              Clear all
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

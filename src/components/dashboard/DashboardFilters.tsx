'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import FilterBar from '@/components/media/FilterBar';
import MediaGrid from '@/components/media/MediaGrid';
import { useIngest2027 } from '@/hooks/useIngest2027';

const FILTER_OPTIONS: Record<string, string[]> = {
  Year: ['2027', '2026', '2025', '2024', '2023', '2022'],
  Month: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  Quality: ['Event', 'Virtual', 'Hybrid', 'F2F', 'Online', 'Webinar', 'Live', 'Activation', 'Booth', 'Recording'],
  Venue: ['SMX Convention Center', 'Convention Center', 'Grand Ballroom', 'Main Stage', 'Outdoor', 'Online'],
  Supplier: ['Beatbox', 'Stage Line', 'GMD PRO'],
  Client: [],
};

function getFiltersFromSearchParams(searchParams: URLSearchParams): Record<string, string> {
  const filters: Record<string, string> = {};
  for (const [key, values] of Object.entries(FILTER_OPTIONS)) {
    const param = searchParams.get(key.toLowerCase());
    if (param && values.includes(param)) {
      filters[key] = param;
    }
  }
  if (!filters.Year) {
    filters.Year = '2026';
  }
  const clientParam = searchParams.get('client');
  if (clientParam) {
    filters.Client = clientParam;
  }
  const dateRangeStart = searchParams.get('dateRangeStart');
  if (dateRangeStart) {
    filters.dateRangeStart = dateRangeStart;
  }
  const dateRangeEnd = searchParams.get('dateRangeEnd');
  if (dateRangeEnd) {
    filters.dateRangeEnd = dateRangeEnd;
  }
  return filters;
}

function buildQueryString(filters: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(filters)) {
    if (val) {
      params.set(key.toLowerCase(), val);
    }
  }
  return params.toString();
}

export default function DashboardFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Record<string, string>>(() => getFiltersFromSearchParams(searchParams));
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('client') || '');
  const [clientOptions, setClientOptions] = useState<string[]>([]);
  const isInternalUpdate = useRef(false);
  const { status: ingestStatus } = useIngest2027();

  useEffect(() => {
    fetch('/api/clients')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.clients)) setClientOptions(data.clients);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (ingestStatus?.status === 'ingested') {
      router.refresh();
    }
  }, [ingestStatus, router]);

  useEffect(() => {
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
      return;
    }

    const urlFilters = getFiltersFromSearchParams(searchParams);
    setFilters((prev) => {
      const merged = { ...prev, ...urlFilters };
      return merged;
    });
    const clientParam = searchParams.get('client');
    if (clientParam !== null) {
      setSearchQuery(clientParam);
    }
  }, [searchParams]);

  useEffect(() => {
    const query = buildQueryString(filters);
    const currentQuery = searchParams.toString();

    if (query !== currentQuery) {
      isInternalUpdate.current = true;
      router.replace(query ? `?${query}` : '?', { scroll: false });
    }
  }, [filters, router, searchParams]);

  const handleFilterChange = useCallback((filterName: string, value: string) => {
    setFilters((prev) => {
      const next = value ? { ...prev, [filterName]: value } : { ...prev, [filterName]: '' };
      return next;
    });
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    setFilters((prev) => {
      const next = { ...prev };
      if (value) {
        next.Client = value;
      } else {
        delete next.Client;
      }
      return next;
    });
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({});
    setSearchQuery('');
  }, []);

  const handleClearDateFilter = useCallback(() => {
    setFilters((prev) => {
      const next = { ...prev };
      delete next.date;
      delete next.dateRangeStart;
      delete next.dateRangeEnd;
      return next;
    });
  }, []);

  return (
    <>
      <FilterBar
        selected={filters}
        onFilterChange={handleFilterChange}
        onClear={handleClearFilters}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        clientOptions={clientOptions}
      />
      {(filters.date || filters.dateRangeStart || filters.dateRangeEnd) && (
        <div className="flex items-center gap-2 mt-3">
          <span className="font-label-caps text-label-caps text-on-surface-variant">
            {filters.date
              ? `Date: ${filters.date}`
              : `Date Range: ${filters.dateRangeStart} - ${filters.dateRangeEnd}`}
          </span>
          <button
            onClick={handleClearDateFilter}
            className="font-label-caps text-label-caps text-error hover:text-error/80 transition-colors"
          >
            Clear date filter
          </button>
        </div>
      )}
      <MediaGrid filters={filters} searchQuery={searchQuery} />
    </>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import Icon from '@/components/ui/Icon';

export default function Sidebar() {
  const { data: session } = useSession();
  const [activeNav, setActiveNav] = useState('Latest');
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentYear = searchParams.get('year') || '2026';

  const navItems = [
    { name: 'Latest', icon: 'history', href: '/dashboard' },
    { name: 'Upcoming', icon: 'event_upcoming', href: '/dashboard?focus=upcoming' },
    { name: 'Featured', icon: 'star', href: '/dashboard' },
    { name: 'Year', icon: 'calendar_today', href: '/dashboard' },
    { name: 'Projects', icon: 'assignment', href: '/projects' },
  ];

  const years = [2027, 2026, 2025, 2024, 2023, 2022];

  return (
    <aside
      className="hidden md:flex flex-col gap-stack-md py-stack-lg border-r border-outline-variant w-sidebar-width h-[calc(100vh-5rem)] bg-surface-container-lowest sticky top-20 flex-shrink-0"
      role="navigation"
      aria-label="Archive filters"
    >
      <div className="px-container-padding mb-4 border-b border-outline-variant pb-4">
        <h2 className="font-label-caps text-label-caps text-on-surface-variant">ARCHIVE FILTERS</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Systematic Broadcast Data</p>
      </div>
      <nav aria-label="Primary navigation">
        <ul className="flex flex-col gap-2">
          {navItems.map((item) => (
            <li key={item.name}>
              <Link
                href={item.href}
                onClick={() => setActiveNav(item.name)}
                className={`flex items-center gap-3 px-container-padding py-2 border-l-4 transition-all duration-200 ${
                  activeNav === item.name
                    ? 'border-primary bg-surface-container font-bold text-primary'
                    : 'border-transparent text-on-surface-variant hover:bg-surface-container-low hover:pl-7'
                }`}
                aria-current={activeNav === item.name ? 'page' : undefined}
              >
                <Icon name={item.icon} className="text-outline group-hover:text-primary transition-colors" size={24} />
                <span className="font-body-sm text-body-sm">{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="px-container-padding mt-6">
        <div className="border border-outline-variant rounded-lg bg-surface-container-low p-3">
          <h3 className="font-label-caps text-label-caps text-primary mb-2">TOOLS</h3>
          <ul className="flex flex-col gap-1">
            <li>
              <Link
                href="/tools/video-converter"
                className="flex items-center gap-2 px-2 py-1.5 rounded transition-colors text-on-surface-variant hover:bg-surface-container hover:text-primary"
              >
                <span className="font-body-sm text-body-sm">Video Converter</span>
              </Link>
            </li>
            <li>
              <Link
                href="/tools/url-downloader"
                className="flex items-center gap-2 px-2 py-1.5 rounded transition-colors text-on-surface-variant hover:bg-surface-container hover:text-primary"
              >
                <span className="font-body-sm text-body-sm">URL Downloader</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-auto px-container-padding">
        <div className="bg-surface-container-low p-4 rounded-lg border border-outline-variant">
          <h3 className="font-label-caps text-label-caps mb-2 border-b border-outline-variant pb-1">YEAR</h3>
          <div className="grid grid-cols-2 gap-2 mt-2" role="list" aria-label="Filter by year">
            {years.map((year) => {
              const isActive = String(year) === currentYear;
              return (
                <button
                  key={year}
                  onClick={() => router.push(`/dashboard?year=${year}`)}
                  className={`font-body-sm text-body-sm text-left px-2 py-1 rounded transition-colors ${
                    isActive
                      ? 'text-primary font-bold bg-surface-container'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                  }`}
                  aria-label={`Filter by year ${year}`}
                  aria-pressed={isActive}
                >
                  {year}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="px-container-padding pt-4 border-t border-outline-variant">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center">
            <span className="font-label-caps text-label-caps text-primary">
              {session?.user?.name?.[0]?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-body-sm text-body-sm font-bold text-primary truncate">
              {session?.user?.name || 'User'}
            </p>
            <p className="font-label-caps text-label-caps text-on-surface-variant">
              {session?.user?.role || 'Viewer'}
            </p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors"
            aria-label="Sign out"
          >
            <Icon name="logout" size={24} />
          </button>
        </div>
      </div>
    </aside>
  );
}

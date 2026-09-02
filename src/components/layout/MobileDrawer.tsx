'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import Icon from '@/components/ui/Icon';

const NAV_ITEMS = [
  { name: 'Latest', icon: 'history', href: '/dashboard' },
  { name: 'Upcoming', icon: 'event_upcoming', href: '/dashboard' },
  { name: 'Featured', icon: 'star', href: '/dashboard' },
  { name: 'Year', icon: 'calendar_today', href: '/dashboard' },
];

const YEARS = [2023, 2027, 2022, 2026, 2021, 2025, 2020, 2024];

export default function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: session } = useSession();
  const [activeNav, setActiveNav] = useState('Latest');

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    },
    [open, onClose]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside
        role="navigation"
        aria-label="Mobile archive filters"
        className={`fixed top-0 left-0 h-full w-sidebar-width bg-surface-container-lowest border-r border-outline-variant z-50 transform transition-transform duration-300 md:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-container-padding h-20 border-b border-outline-variant">
          <h2 className="font-label-caps text-label-caps text-on-surface-variant">ARCHIVE FILTERS</h2>
          <button
            onClick={onClose}
            aria-label="Close navigation"
            className="p-2 -mr-2 text-on-surface-variant hover:text-primary transition-colors"
          >
            <Icon name="close" size={24} />
          </button>
        </div>

        <nav className="flex flex-col gap-2 px-container-padding py-stack-md" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => {
                setActiveNav(item.name);
                onClose();
              }}
              className={`flex items-center gap-3 px-4 py-3 border-l-4 transition-all duration-200 rounded-r ${
                activeNav === item.name
                  ? 'border-primary bg-surface-container font-bold text-primary'
                  : 'border-transparent text-on-surface-variant hover:bg-surface-container-low hover:pl-6'
              }`}
              aria-current={activeNav === item.name ? 'page' : undefined}
            >
              <Icon name={item.icon} size={24} />
              <span className="font-body-sm text-body-sm">{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="px-container-padding mt-auto">
          <div className="bg-surface-container-low p-4 rounded-lg border border-outline-variant">
            <h3 className="font-label-caps text-label-caps mb-2 border-b border-outline-variant pb-1">YEAR</h3>
            <div className="grid grid-cols-2 gap-2 mt-2" role="list" aria-label="Filter by year">
              {YEARS.map((year) => (
                <button
                  key={year}
                  className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary text-left px-2 py-1 rounded transition-colors"
                  aria-label={`Filter by year ${year}`}
                >
                  {year}
                </button>
              ))}
            </div>
          </div>
        </div>

        {session?.user && (
          <div className="px-container-padding pt-4 border-t border-outline-variant">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center">
                <span className="font-label-caps text-label-caps text-primary">
                  {session.user.name?.[0]?.toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-body-sm text-body-sm font-bold text-primary truncate">
                  {session.user.name || 'User'}
                </p>
                <p className="font-label-caps text-label-caps text-on-surface-variant">
                  {session.user.role || 'Viewer'}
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
        )}
      </aside>
    </>
  );
}

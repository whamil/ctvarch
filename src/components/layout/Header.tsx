'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { canIngestEvent, canAccessAdmin } from '@/lib/rbac';
import MobileDrawer from './MobileDrawer';
import Icon from '@/components/ui/Icon';

export default function Header() {
  const { data: session } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('ctv-theme') : null;
    if (stored === 'dark') {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  useEffect(() => {
    fetch('/api/admin/branding')
      .then((res) => res.json())
      .then((data) => {
        if (data?.branding?.logo_url) {
          setLogoUrl(data.branding.logo_url);
        }
      })
      .catch(() => {
        // fallback to default logo
      });
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('ctv-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('ctv-theme', 'light');
      }
      return next;
    });
  };

  const userRole = session?.user?.role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
  const canIngest = userRole ? canIngestEvent(userRole) : false;
  const canAdmin = userRole ? canAccessAdmin(userRole) : false;

  return (
    <>
      <header
        role="banner"
        className="flex justify-between items-center h-20 px-container-padding w-full sticky top-0 z-50 bg-surface-container-lowest border-b border-outline-variant"
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            aria-controls="mobile-drawer"
            className="md:hidden p-2 -ml-2 text-on-surface-variant hover:text-primary transition-colors"
          >
            <Icon name="menu" size={24} />
          </button>

          <Link href="/dashboard" className="flex items-center" aria-label="CTV Archive home">
            <Image
              src={logoUrl || '/img/ctvlogosvg.svg'}
              alt="CTV Archive"
              width={180}
              height={50}
              priority
              className="h-10 w-auto"
            />
          </Link>

          <nav className="hidden md:flex gap-4 ml-8" aria-label="Primary">
            <Link
              href="/dashboard"
              className="font-label-caps text-label-caps text-primary border-b-2 border-primary pb-1"
              aria-current="page"
            >
              Coverage
            </Link>
            <Link
              href="/sde"
              className="font-label-caps text-label-caps text-on-surface-variant hover:bg-surface-container transition-colors px-2 py-1 rounded"
            >
              SDE
            </Link>
            <Link
              href="/livestream"
              className="font-label-caps text-label-caps text-on-surface-variant hover:bg-surface-container transition-colors px-2 py-1 rounded flex items-center gap-1"
            >
              Livestream
              <span className="w-2 h-2 rounded-full bg-secondary" aria-hidden="true" />
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
           <button
             onClick={toggleTheme}
             aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
             className="p-2 rounded-DEFAULT border border-outline-variant text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-all duration-200"
             title={isDark ? 'Light mode' : 'Dark mode'}
           >
             <Icon name={isDark ? 'light_mode' : 'dark_mode'} size={24} />
           </button>

          {canIngest && (
            <Link
              href="/ingest-event"
              className="bg-primary text-on-primary font-label-caps text-label-caps px-4 py-2 rounded-DEFAULT hover:opacity-90 transition-opacity inline-flex items-center gap-2"
            >
              <Icon name="upload" size={18} />
              Ingest Event
            </Link>
          )}
          {canAdmin && (
            <Link
              href="/admin"
              className="border border-outline-variant text-primary font-label-caps text-label-caps px-4 py-2 rounded-DEFAULT hover:bg-surface-container-low transition-colors"
            >
              Admin
            </Link>
          )}
        </div>
      </header>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Icon from '@/components/ui/Icon';

const navItems = [
  { name: 'Dashboard', href: '/admin', icon: 'dashboard' },
  { name: 'Users', href: '/admin/users', icon: 'people' },
  { name: 'Login Activity', href: '/admin/login-audit', icon: 'history' },
  { name: 'Branding', href: '/admin/branding', icon: 'palette' },
];

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <header className="flex justify-between items-center h-16 px-container-padding w-full border-b border-outline-variant bg-surface-container-lowest">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="flex items-center">
            <h1 className="text-headline-sm font-headline-sm font-bold text-primary">
              Admin <span className="text-on-surface-variant font-headline-sm text-headline-sm">Dashboard</span>
            </h1>
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="font-label-caps text-label-caps text-on-surface-variant hover:text-primary transition-colors"
          >
            Back to Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center">
              <span className="font-label-caps text-label-caps text-primary">
                {session?.user?.name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <span className="font-body-sm text-body-sm text-primary hidden sm:inline">{session?.user?.name}</span>
          </div>
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden md:flex flex-col w-64 border-r border-outline-variant bg-surface-container-lowest">
          <nav className="flex flex-col gap-1 p-4" aria-label="Admin navigation">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-DEFAULT transition-colors ${
                    isActive
                      ? 'bg-surface-container text-primary font-bold'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                  }`}
                >
                  <Icon name={item.icon} size={20} />
                  <span className="font-body-sm text-body-sm">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 overflow-y-auto p-container-padding" role="main">
          {children}
        </main>
      </div>
    </div>
  );
}

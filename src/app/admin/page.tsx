import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ClearAllVideosButton from './ClearAllVideosButton';

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Admin Dashboard</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Manage users, monitor activity, and customize branding.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link href="/admin/users" className="block bg-surface-container-low border border-outline-variant rounded-lg p-4 hover:border-primary transition-colors">
          <h3 className="font-label-caps text-label-caps text-primary">Users</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Manage accounts, roles, and access.</p>
        </Link>
        <Link href="/admin/login-audit" className="block bg-surface-container-low border border-outline-variant rounded-lg p-4 hover:border-primary transition-colors">
          <h3 className="font-label-caps text-label-caps text-primary">Login Activity</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Audit login history and security events.</p>
        </Link>
        <Link href="/admin/branding" className="block bg-surface-container-low border border-outline-variant rounded-lg p-4 hover:border-primary transition-colors">
          <h3 className="font-label-caps text-label-caps text-primary">Branding</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Customize logo, titles, and colors.</p>
        </Link>
        <Link href="/admin/settings" className="block bg-surface-container-low border border-outline-variant rounded-lg p-4 hover:border-primary transition-colors">
          <h3 className="font-label-caps text-label-caps text-primary">Settings</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Configure upload paths and storage.</p>
        </Link>
        <ClearAllVideosButton />
      </div>
    </div>
  );
}

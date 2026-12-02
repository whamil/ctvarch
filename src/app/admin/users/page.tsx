import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function AdminUsersPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-primary">User Management</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Monitor and manage user accounts.</p>
        </div>
      </div>
      <div className="bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden">
        <div className="p-4 border-b border-outline-variant">
          <p className="font-body-sm text-body-sm text-on-surface-variant">User list and management controls will appear here.</p>
        </div>
      </div>
    </div>
  );
}

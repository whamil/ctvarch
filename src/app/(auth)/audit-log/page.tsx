import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';

export default async function AuditLogPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-container-padding" role="main" aria-label="Audit log">
          <div className="max-w-5xl mx-auto space-y-4">
            <div>
              <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Login Activity</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Audit authentication events and security activity.</p>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden">
              <div className="p-4 border-b border-outline-variant">
                <p className="font-body-sm text-body-sm text-on-surface-variant">Authentication audit log will appear here.</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

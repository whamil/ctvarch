import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { isLocalDevelopmentAuthBypass } from '@/lib/local-development-auth';
import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import EventCardStripWrapper from '@/components/media/EventCardStripWrapper';
import DashboardFilters from '@/components/dashboard/DashboardFilters';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session && !isLocalDevelopmentAuthBypass()) {
    redirect('/login');
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-container-padding" role="main" aria-label="Dashboard main content">
          <EventCardStripWrapper />
          <DashboardFilters />
        </main>
      </div>
    </div>
  );
}

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function Home() {
  const session = await getServerSession(authOptions);

  if (session) {
    redirect('/dashboard');
  }

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center space-y-4">
        <h1 className="font-display-lg text-display-lg text-primary">CTV ARCHIVE</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md">
          High-fidelity archival and event management platform for systematic broadcast data.
        </p>
        <a
          href="/login"
          className="inline-block bg-primary text-on-primary font-label-caps text-label-caps px-6 py-3 rounded-DEFAULT hover:opacity-90 transition-opacity"
        >
          Sign In
        </a>
      </div>
    </div>
  );
}

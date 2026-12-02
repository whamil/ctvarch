'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useIngest2027 } from '@/hooks/useIngest2027';

export default function IngestEventPage() {
  const router = useRouter();
  const { status, isChecking } = useIngest2027();

  useEffect(() => {
    if (status?.status === 'ingested') {
      router.replace('/dashboard');
    }
  }, [status, router]);

  return (
    <div className="flex flex-1 items-center justify-center p-container-padding">
      <div className="max-w-md text-center space-y-4">
        <h1 className="font-headline text-headline text-primary">Ingest Event</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Go to the Dashboard, find the project coverage you want to update, and use the ingest action on that item.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container-low transition-colors"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity"
          >
            Go to Dashboard
          </button>
        </div>
        {isChecking && (
          <p className="font-body-xs text-body-xs text-on-surface-variant">Checking 2027 availability...</p>
        )}
      </div>
    </div>
  );
}

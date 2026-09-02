'use client';

import { useEffect, useState } from 'react';

interface IngestStatus {
  status: 'waiting' | 'ingested' | 'error';
  message: string;
  checkedAt?: string;
  output?: string[];
  error?: string;
}

export function useIngest2027(checkIntervalMs = 5 * 60 * 1000) {
  const [status, setStatus] = useState<IngestStatus | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const checkAndIngest = async () => {
    setIsChecking(true);
    try {
      const res = await fetch('/api/ingest-2027');
      const data = await res.json();
      setStatus(data);
    } catch (error) {
      setStatus({
        status: 'error',
        message: 'Failed to check 2027 availability',
        error: String(error),
      });
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    checkAndIngest();
    const interval = setInterval(checkAndIngest, checkIntervalMs);
    return () => clearInterval(interval);
  }, [checkIntervalMs]);

  return { status, isChecking, checkAndIngest };
}

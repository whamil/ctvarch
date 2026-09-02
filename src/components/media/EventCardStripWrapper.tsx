'use client';

import dynamic from 'next/dynamic';

const EventCardStrip = dynamic(() => import('@/components/media/EventCardStrip'), {
  ssr: false,
  loading: () => <p className="font-label-caps text-label-caps text-on-surface-variant">[LOADING...]</p>,
});

export default function EventCardStripWrapper() {
  return <EventCardStrip />;
}

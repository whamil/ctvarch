'use client';

import { useState } from 'react';
import { motion, Variants } from 'framer-motion';
import Image from 'next/image';
import { formatDate } from '@/lib/format';

export interface MediaCardProps {
  id: string;
  title: string;
  client: string;
  brand: string;
  date: string;
  month: string;
  year: string;
  thumbnailUrl?: string;
  streamUrl?: string;
  quality?: string;
  altText?: string;
  index?: number;
  onEdit?: (item: MediaCardProps) => void;
  venue?: string;
  timeOfEvent?: string;
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.05,
      duration: 0.25,
      ease: 'easeOut',
    } as const,
  }),
};

export default function MediaCard({
  id,
  title,
  client,
  brand,
  date,
  month,
  year,
  thumbnailUrl,
  streamUrl,
  quality,
  altText,
  index = 0,
  onEdit,
  venue,
  timeOfEvent,
}: MediaCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <motion.article
      variants={itemVariants}
      custom={index}
      className="bg-surface-container-lowest border border-outline-variant rounded-DEFAULT overflow-hidden hover:border-primary transition-colors cursor-pointer flex flex-col"
      tabIndex={0}
      role="article"
      aria-label={`${client} - ${brand} - ${date}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
        }
      }}
    >
      <div className="aspect-video relative overflow-hidden bg-surface-container">
        {!imgError && thumbnailUrl ? (
          <Image
            src={thumbnailUrl}
            alt={altText || title}
            fill
            unoptimized
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-container text-on-surface-variant">
            <span className="font-label-caps text-label-caps">No Preview</span>
          </div>
        )}
        {quality === 'LIVE' && (
          <div className="absolute top-2 left-2 bg-background/90 backdrop-blur-sm px-2 py-1 rounded border border-outline-variant/50">
            <span className="font-label-caps text-label-caps text-primary">LIVE</span>
          </div>
        )}
        {streamUrl && (
          <div className="absolute top-2 right-2 bg-primary/90 backdrop-blur-sm px-2 py-1 rounded border border-primary/50">
            <span className="font-label-caps text-label-caps text-on-primary">HAS VIDEO</span>
          </div>
        )}
      </div>
      <div className="p-3 border-t border-outline-variant flex-1 flex flex-col justify-between">
        <div className="flex justify-between items-start mb-2">
          <div className="flex flex-col gap-1">
            <time className="font-label-caps text-label-caps text-on-surface-variant" dateTime={date}>
              {formatDate(date)}
            </time>
          </div>
          {onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit({ id, title, client, brand, date, month, year, thumbnailUrl, streamUrl, quality });
              }}
              className="p-1 hover:bg-surface-container-low rounded transition-colors"
              aria-label="Edit project"
            >
              <svg className="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="font-body-sm text-body-sm font-bold text-primary truncate">{client}</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant truncate">{brand}</p>
          {(venue || timeOfEvent) && (
            <p className="font-body-xs text-body-xs text-on-surface-variant truncate mt-1">
              {[venue, timeOfEvent].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      </div>
    </motion.article>
  );
}

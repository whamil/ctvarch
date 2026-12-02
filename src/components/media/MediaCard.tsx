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
  onIngest?: (item: MediaCardProps) => void;
  onEdit?: (item: MediaCardProps) => void;
  onPlayVideo?: (url: string, title: string, mimeType?: string, autoPlay?: boolean) => void;
  onDownload?: (item: MediaCardProps) => void;
  onClear?: (item: MediaCardProps) => void;
  videoMimeType?: string;
  userRole?: 'ADMIN' | 'EDITOR' | 'VIEWER';
  venue?: string;
  timeOfEvent?: string;
  videoId?: string;
  videoServerUrl?: string;
  jellyfinDownloadUrl?: string;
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
  onIngest,
  onEdit,
  onPlayVideo,
  onDownload,
  onClear,
  videoMimeType,
  userRole,
  venue,
  timeOfEvent,
  videoId,
  videoServerUrl,
  jellyfinDownloadUrl,
}: MediaCardProps) {
  const [imgError, setImgError] = useState(false);
  const canEdit = userRole === 'ADMIN';
  const canDownload = userRole === 'ADMIN' || userRole === 'EDITOR' || userRole === 'VIEWER';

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
      <div className="aspect-video relative overflow-hidden bg-surface-container group">
        {!imgError && thumbnailUrl ? (
          <Image
            src={thumbnailUrl}
            alt={altText || title}
            fill
            unoptimized
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-110"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            onError={() => setImgError(true)}
            priority={index === 0}
            fetchPriority={index === 0 ? 'high' : 'auto'}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-container">
            <Image
              src="/img/ctvlogosvg.svg"
              alt="CTV"
              width={200}
              height={80}
              className="w-3/4 h-auto max-h-24 object-contain transition-transform duration-300 ease-out group-hover:scale-110"
            />
          </div>
        )}
        {quality === 'LIVE' && (
          <div className="absolute top-2 left-2 bg-background/90 backdrop-blur-sm px-2 py-1 rounded border border-outline-variant/50">
            <span className="font-label-caps text-label-caps text-primary">LIVE</span>
          </div>
        )}
        {streamUrl && (
          <div
            className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if (!onPlayVideo) return;
              onPlayVideo(streamUrl, title, videoMimeType, true);
            }}
          >
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center border border-white/30">
              <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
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
          <div className="flex gap-1">
            {canEdit && onIngest && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onIngest({ id, title, client, brand, date, month, year, thumbnailUrl, streamUrl, quality, videoMimeType, videoId, venue, timeOfEvent, videoServerUrl });
                }}
                className="p-1 hover:bg-surface-container-low rounded transition-colors"
                 aria-label="Ingest event"
                 title="Ingest video and thumbnail"
              >
                <svg className="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </button>
            )}
            {canEdit && onEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit({ id, title, client, brand, date, month, year, thumbnailUrl, streamUrl, quality, videoMimeType, videoId, venue, timeOfEvent, videoServerUrl });
                }}
                className="p-1 hover:bg-surface-container-low rounded transition-colors"
                aria-label="Edit project"
              >
                <svg className="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            )}
            {canDownload && onDownload && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDownload({ id, title, client, brand, date, month, year, thumbnailUrl, streamUrl, quality, videoMimeType, videoId, jellyfinDownloadUrl });
                }}
                className="p-1 hover:bg-surface-container-low rounded transition-colors"
                aria-label="Download video"
              >
                <svg className="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>
            )}
            {canEdit && onClear && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClear({ id, title, client, brand, date, month, year, thumbnailUrl, streamUrl, quality, videoMimeType, videoId });
                }}
                className="p-1 hover:bg-surface-container-low rounded transition-colors"
                aria-label="Remove video"
                title="Remove video and thumbnail"
              >
                <svg className="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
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

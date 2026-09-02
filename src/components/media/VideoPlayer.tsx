'use client';

import { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

interface VideoPlayerProps {
  src: string;
  title: string;
  onClose: () => void;
}

export default function VideoPlayerComponent({ src, title, onClose }: VideoPlayerProps) {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const modal = (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-4 border-b border-outline-variant">
          <h3 className="font-headline-sm text-headline-sm text-primary truncate">{title}</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-surface-container-low rounded-DEFAULT transition-colors"
            aria-label="Close video player"
          >
            <svg className="w-6 h-6 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4">
          <video
            controls
            autoPlay
            className="w-full rounded-DEFAULT"
            style={{ maxHeight: '70vh' }}
            src={src}
          >
            Your browser does not support the video tag.
          </video>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modal, document.body);
  }

  return null;
}

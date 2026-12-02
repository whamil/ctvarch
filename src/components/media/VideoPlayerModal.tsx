'use client';

import { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import 'video.js/dist/video-js.css';

interface VideoPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  title: string;
  autoPlay?: boolean;
  useVideoJs?: boolean;
}

export default function VideoPlayerModal({ isOpen, onClose, videoUrl, title, autoPlay = false, useVideoJs = false }: VideoPlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !videoRef.current) return;

    const video = videoRef.current;
    video.load();
    if (autoPlay) {
      video.play().catch(() => {});
    }
  }, [isOpen, videoUrl, autoPlay]);

  useEffect(() => {
    if (!isOpen || !useVideoJs || !containerRef.current) return;

    let player: any = null;

    const initPlayer = async () => {
      try {
        const videojs = (await import('video.js')).default;
        
        if (containerRef.current && !playerRef.current) {
          player = videojs(containerRef.current, {
            controls: true,
            autoplay: autoPlay,
            preload: 'auto',
            sources: [{
              src: videoUrl,
              type: 'video/mp4',
            }],
          });
          playerRef.current = player;
        }
      } catch (error) {
        console.error('Failed to initialize Video.js player:', error);
      }
    };

    initPlayer();

    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.dispose();
        } catch (e) {
          // ignore dispose errors
        }
        playerRef.current = null;
      }
    };
  }, [isOpen, videoUrl, autoPlay, useVideoJs]);

  if (!isOpen) return null;

  const modal = (
    <div
      className="fixed inset-0 bg-black/90 z-[200] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-headline-sm text-headline-sm text-primary">{title}</h3>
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
        <div className="rounded-xl overflow-hidden border border-outline-variant/40 bg-black">
          {useVideoJs ? (
            <div ref={containerRef} className="w-full max-h-[75vh]" style={{ borderRadius: '0.75rem' }} />
          ) : (
            <video
              ref={videoRef}
              controls
              autoPlay={autoPlay}
              preload="auto"
              className="w-full max-h-[75vh]"
              style={{ borderRadius: '0.75rem' }}
              src={videoUrl}
            >
              Your browser does not support the video tag.
            </video>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modal, document.body);
  }

  return null;
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import VideoPlayerComponent from './VideoPlayer';
import { formatDate } from '@/lib/format';

interface ProjectCard {
  date: string | null;
  client: string;
  brand: string | null;
  venue: string | null;
  timeOfEvent: string | null;
}

interface MonthData {
  month: string;
  year: string;
  projects: ProjectCard[];
}

interface ProjectListModalProps {
  monthData: MonthData | null;
  onClose: () => void;
}

const SAMPLE_VIDEOS = [
  'https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8',
  'https://demo.unified-streaming.com/k8s/features/stable/video/tears_of_steel/tears_of_steel.ism/.m3u8',
  'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
];

export default function ProjectListModal({ monthData, onClose }: ProjectListModalProps) {
  const [selectedVideo, setSelectedVideo] = useState<{ src: string; title: string } | null>(null);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      if (selectedVideo) {
        setSelectedVideo(null);
      } else if (monthData) {
        onClose();
      }
    }
  }, [monthData, onClose, selectedVideo]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const getVideoSrc = (index: number) => {
    return SAMPLE_VIDEOS[index % SAMPLE_VIDEOS.length];
  };

  const modalContent = (
    <AnimatePresence>
      {monthData && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center p-4 border-b border-outline-variant">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-primary">
                  {monthData.month} {monthData.year}
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  {monthData.projects.length} projects
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-surface-container-low rounded-DEFAULT transition-colors"
                aria-label="Close project list"
              >
                <svg className="w-6 h-6 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-2">
                {monthData.projects.map((project, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-3 border border-outline-variant rounded-DEFAULT hover:border-primary hover:bg-surface-container-low cursor-pointer transition-all"
                    onClick={() => setSelectedVideo({
                      src: getVideoSrc(index),
                      title: `${project.client} - ${project.brand || 'Project'}`,
                    })}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="font-label-caps text-label-caps text-on-surface-variant mb-1">
                          {formatDate(project.date)}
                        </div>
                        <div className="font-body-sm text-body-sm font-bold text-primary truncate">
                          {project.client}
                        </div>
                        {project.brand && (
                          <div className="font-body-sm text-body-sm text-on-surface-variant truncate mt-1">
                            {project.brand}
                          </div>
                        )}
                        {(project.venue || project.timeOfEvent) && (
                          <div className="font-body-xs text-body-xs text-on-surface-variant mt-1.5 truncate">
                            {[project.venue, project.timeOfEvent].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </div>
                      <div className="ml-3 flex-shrink-0">
                        <svg className="w-8 h-8 text-outline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const videoPlayer = selectedVideo ? (
    <VideoPlayerComponent
      src={selectedVideo.src}
      title={selectedVideo.title}
      onClose={() => setSelectedVideo(null)}
    />
  ) : null;

  if (typeof document !== 'undefined') {
    return createPortal(
      <>
        {modalContent}
        {videoPlayer}
      </>,
      document.body
    );
  }

  return null;
}

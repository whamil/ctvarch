'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { formatDate } from '@/lib/format';
import VideoPlayerModal from './VideoPlayerModal';

interface ProjectCard {
  date: string | null;
  client: string;
  brand: string | null;
  venue: string | null;
  timeOfEvent: string | null;
  natureOfRequirement?: string | null;
  supplier?: string | null;
  creativeDevelopment?: Record<string, string>;
  projectManagement?: Record<string, string>;
  eventProductionTeam?: Record<string, string>;
  [key: string]: any;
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

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-start py-2 border-b border-outline-variant/40 last:border-b-0">
      <span className="font-label-caps text-label-caps text-on-surface-variant flex-shrink-0 mr-4">{label}</span>
      <span className="font-body-sm text-body-sm text-on-surface text-right">{value}</span>
    </div>
  );
}

function Section({ title, data }: { title: string; data: Record<string, string> | null | undefined }) {
  if (!data || Object.keys(data).length === 0) return null;
  const entries = Object.entries(data).filter(([, v]) => v && v.trim() !== '');
  if (entries.length === 0) return null;

  return (
    <div className="mt-6">
      <h4 className="font-label-caps text-label-caps text-primary mb-3 pb-2 border-b border-outline-variant/60">{title}</h4>
      <div>
        {entries.map(([key, value]) => (
          <InfoRow key={key} label={key} value={value} />
        ))}
      </div>
    </div>
  );
}

export default function ProjectListModal({ monthData, onClose }: ProjectListModalProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectCard | null>(null);
  const [loading, setLoading] = useState(false);
  const [playingVideo, setPlayingVideo] = useState<{ url: string; title: string; mimeType?: string } | null>(null);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      if (playingVideo) {
        setPlayingVideo(null);
      } else if (selectedProject) {
        setSelectedProject(null);
      } else if (monthData) {
        onClose();
      }
    }
  }, [monthData, onClose, selectedProject, playingVideo]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleProjectClick = async (project: ProjectCard) => {
    setLoading(true);
    try {
      const url = new URL('/api/projects', window.location.origin);
      if (project.date) url.searchParams.set('date', project.date);
      if (project.client) url.searchParams.set('client', project.client);
      
      const res = await fetch(url.toString(), { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const projects: any[] = [];
        for (const yearKey of Object.keys(data.projects || {})) {
          projects.push(...data.projects[yearKey]);
        }
        
        const matchedProject = projects.find((p: any) => 
          p.date === project.date && 
          p.client === project.client
        );
        
        if (matchedProject) {
          setSelectedProject({
            ...project,
            natureOfRequirement: matchedProject.natureOfRequirement,
            supplier: matchedProject.supplier,
            creativeDevelopment: matchedProject.creativeDevelopment,
            projectManagement: matchedProject.projectManagement,
            eventProductionTeam: matchedProject.eventProductionTeam,
            videoStreamUrl: matchedProject.videoStreamUrl,
          } as ProjectCard);
        } else {
          setSelectedProject(project);
        }
      } else {
        setSelectedProject(project);
      }
    } catch {
      setSelectedProject(project);
    } finally {
      setLoading(false);
    }
  };

  const modalContent = (
    <AnimatePresence>
      {monthData && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', damping: 24, stiffness: 300 }}
            className="bg-surface-container-lowest border border-outline-variant rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/60">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-primary">
                  {selectedProject ? 'Project Details' : `${monthData.month} ${monthData.year}`}
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  {selectedProject 
                    ? `${selectedProject.client}${selectedProject.brand ? ` - ${selectedProject.brand}` : ''}`
                    : `${monthData.projects.length} projects`
                  }
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedProject && (
                  <button
                    onClick={() => setSelectedProject(null)}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-label-caps font-label-caps text-primary hover:bg-surface-container-low rounded-lg transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-surface-container-low rounded-lg transition-colors"
                  aria-label="Close"
                >
                  <svg className="w-5 h-5 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="py-12 text-center">
                  <div className="inline-block w-6 h-6 border-2 border-outline-variant border-t-primary rounded-full animate-spin mb-3" />
                  <p className="font-label-caps text-label-caps text-on-surface-variant">Loading...</p>
                </div>
              ) : selectedProject ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="p-6"
                >
                  <button
                    onClick={() => setSelectedProject(null)}
                    className="sm:hidden flex items-center gap-1.5 mb-4 font-label-caps text-label-caps text-primary hover:text-primary/80 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to list
                  </button>

                  <div className="bg-surface-container-low/50 rounded-xl p-5 border border-outline-variant/40 mb-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                      <div>
                        <div className="font-label-caps text-label-caps text-on-surface-variant mb-0.5">Client</div>
                        <div className="font-body-sm text-body-sm text-on-surface font-medium">{selectedProject.client}</div>
                      </div>
                      {selectedProject.brand && (
                        <div>
                          <div className="font-label-caps text-label-caps text-on-surface-variant mb-0.5">Brand / Project Code</div>
                          <div className="font-body-sm text-body-sm text-on-surface font-medium">{selectedProject.brand}</div>
                        </div>
                      )}
                      <div>
                        <div className="font-label-caps text-label-caps text-on-surface-variant mb-0.5">Date</div>
                        <div className="font-body-sm text-body-sm text-on-surface font-medium">{formatDate(selectedProject.date)}</div>
                      </div>
                      <div>
                        <div className="font-label-caps text-label-caps text-on-surface-variant mb-0.5">Time of Event</div>
                        <div className="font-body-sm text-body-sm text-on-surface font-medium">{selectedProject.timeOfEvent || '—'}</div>
                      </div>
                      <div>
                        <div className="font-label-caps text-label-caps text-on-surface-variant mb-0.5">Venue</div>
                        <div className="font-body-sm text-body-sm text-on-surface font-medium">{selectedProject.venue || '—'}</div>
                      </div>
                      <div>
                        <div className="font-label-caps text-label-caps text-on-surface-variant mb-0.5">Nature of Requirement</div>
                        <div className="font-body-sm text-body-sm text-on-surface font-medium">{selectedProject.natureOfRequirement || '—'}</div>
                      </div>
                      <div>
                        <div className="font-label-caps text-label-caps text-on-surface-variant mb-0.5">Supplier</div>
                        <div className="font-body-sm text-body-sm text-on-surface font-medium">{selectedProject.supplier || '—'}</div>
                      </div>
                    </div>
                  </div>

                  <Section title="Creative Development" data={selectedProject.creativeDevelopment} />
                  <Section title="Project Management" data={selectedProject.projectManagement} />
                  <Section title="Event Production Team" data={selectedProject.eventProductionTeam} />

                  {selectedProject.videoStreamUrl && (
                    <div className="mt-6 pt-6 border-t border-outline-variant/60">
                      <h4 className="font-label-caps text-label-caps text-primary mb-3">Video</h4>
                      <button
                        onClick={() => setPlayingVideo({
                          url: selectedProject.videoStreamUrl!,
                          title: `${selectedProject.client}${selectedProject.brand ? ` - ${selectedProject.brand}` : ''}`,
                          mimeType: selectedProject.videoMimeType,
                        })}
                        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-xl text-primary font-label-caps text-label-caps transition-colors"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Play Video
                      </button>
                    </div>
                  )}

                  <div className="h-6" />
                </motion.div>
              ) : (
                <div className="p-2">
                  {monthData.projects.map((project, index) => (
                    <motion.button
                      key={index}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.04, duration: 0.25 }}
                      className="w-full text-left p-4 rounded-xl border border-outline-variant/60 hover:border-primary hover:bg-surface-container-low/60 transition-all mb-2 last:mb-0 group"
                      onClick={() => handleProjectClick(project)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-surface-container-low border border-outline-variant/60 font-label-caps text-label-caps text-primary">
                              {formatDate(project.date).split(' ')[0]?.replace(/[^A-Z]/g, '').slice(0, 3) || '---'}
                            </span>
                            <div>
                              <div className="font-body-sm text-body-sm text-on-surface-variant">
                                {formatDate(project.date)}
                              </div>
                            </div>
                          </div>
                          <div className="font-body-sm text-body-sm font-semibold text-primary truncate mt-1.5">
                            {project.client}
                          </div>
                          {project.brand && (
                            <div className="font-body-sm text-body-sm text-on-surface-variant truncate mt-0.5">
                              {project.brand}
                            </div>
                          )}
                          {(project.venue || project.timeOfEvent) && (
                            <div className="font-body-xs text-body-xs text-on-surface-variant/80 mt-1.5 truncate">
                              {[project.venue, project.timeOfEvent].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </div>
                        <div className="ml-4 flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {playingVideo && (
            <VideoPlayerModal
              isOpen={!!playingVideo}
              onClose={() => setPlayingVideo(null)}
              videoUrl={playingVideo.url}
              title={playingVideo.title}
              autoPlay
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }

  return null;
}

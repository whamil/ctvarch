'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import MediaCard, { MediaCardProps } from './MediaCard';

interface MediaGridProps {
  filters?: Record<string, string>;
  searchQuery?: string;
}

interface EditProjectModalProps {
  project: MediaCardProps | null;
  onClose: () => void;
  onSave: (project: MediaCardProps) => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
};

function EditProjectModal({ project, onClose, onSave }: EditProjectModalProps) {
  const [client, setClient] = useState(project?.client || '');
  const [brand, setBrand] = useState(project?.brand || '');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  useEffect(() => {
    if (project) {
      setClient(project.client);
      setBrand(project.brand);
    }
  }, [project]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;

    let streamUrl = project.streamUrl || '';

    if (videoFile) {
      setUploading(true);
      setUploadProgress(0);

      try {
        const formData = new FormData();
        formData.append('file', videoFile);
        formData.append('projectId', project.id);
        formData.append('client', client);
        formData.append('brand', brand);
        formData.append('date', project.date);
        formData.append('month', project.month);
        formData.append('year', project.year);

        const xhr = new XMLHttpRequest();
        const uploadUrl = await new Promise<string>((resolve, reject) => {
          xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
              setUploadProgress(Math.round((event.loaded / event.total) * 100));
            }
          });

          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              const response = JSON.parse(xhr.responseText);
              resolve(response.streamUrl);
            } else {
              reject(new Error('Upload failed'));
            }
          };

          xhr.onerror = () => reject(new Error('Upload failed'));
          xhr.open('POST', '/api/projects/upload-coverage');
          xhr.send(formData);
        });

        streamUrl = uploadUrl;
      } catch (error) {
        console.error('Upload error:', error);
        alert('Failed to upload video');
        setUploading(false);
        return;
      }
    }

    onSave({
      ...project,
      client,
      brand,
      streamUrl,
    });

    setUploading(false);
    onClose();
  };

  if (!project) return null;

  const modal = (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-4 border-b border-outline-variant">
          <h3 className="font-headline-sm text-headline-sm text-primary">Edit Project Coverage</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-surface-container-low rounded-DEFAULT transition-colors"
            aria-label="Close"
          >
            <svg className="w-6 h-6 text-on-surface-variant" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4">
          <div className="space-y-4">
            <div>
              <label htmlFor="client" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                Client
              </label>
              <input
                id="client"
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                required
              />
            </div>

            <div>
              <label htmlFor="brand" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                Brand / Project Code
              </label>
              <input
                id="brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                required
              />
            </div>

            <div>
              <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                Video Coverage
              </label>
              <div className="border-2 border-dashed border-outline-variant rounded-lg p-6 text-center hover:border-primary transition-colors">
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="hidden"
                  id="video-upload"
                />
                <label htmlFor="video-upload" className="cursor-pointer">
                  <svg className="w-12 h-12 text-on-surface-variant mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {videoFile ? videoFile.name : 'Click to upload video'}
                  </span>
                </label>
                {uploading && (
                  <div className="mt-4">
                    <div className="w-full bg-surface-container-low rounded-full h-2 overflow-hidden">
                      <motion.div
                        className="bg-primary h-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">{uploadProgress}%</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container-low transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {uploading ? 'Uploading...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modal, document.body);
  }

  return null;
}

export default function MediaGrid({ filters = {}, searchQuery = '' }: MediaGridProps) {
  const [items, setItems] = useState<MediaCardProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<MediaCardProps | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const url = new URL('/api/projects', window.location.origin);
        const year = filters.Year || '2026';
        if (year) url.searchParams.set('year', year);
        if (filters.Month) url.searchParams.set('month', filters.Month);
        if (filters.Quality) url.searchParams.set('quality', filters.Quality);
        if (filters.Venue) url.searchParams.set('venue', filters.Venue);
        if (filters.Supplier) url.searchParams.set('supplier', filters.Supplier);
        if (searchQuery) url.searchParams.set('client', searchQuery);

        const res = await fetch(url.toString(), { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to load projects');
        const data = await res.json();

        if (!cancelled) {
          const projects: MediaCardProps[] = [];
          for (const year of Object.keys(data.projects || {})) {
            for (const project of data.projects[year]) {
              projects.push({
                id: project.id,
                title: project.brandProjectCode || project.client,
                client: project.client,
                brand: project.brandProjectCode || '',
                date: project.date || '',
                month: project.month,
                year: project.year,
                quality: project.natureOfRequirement,
                venue: project.venue,
                timeOfEvent: project.timeOfEvent,
              });
            }
          }
          setItems(projects);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown error');
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [filters]);

  const handleSave = (updatedProject: MediaCardProps) => {
    setItems(prev => prev.map(item => item.id === updatedProject.id ? updatedProject : item));
  };

  if (loading) {
    return (
      <section aria-labelledby="media-coverage-heading" className="py-8 text-center">
        <p className="font-label-caps text-label-caps text-on-surface-variant">[LOADING...]</p>
      </section>
    );
  }

  if (error) {
    return (
      <section aria-labelledby="media-coverage-heading" className="py-8 text-center">
        <p className="font-body-sm text-body-sm text-error">{error}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="media-coverage-heading">
      <h2 id="media-coverage-heading" className="sr-only">
        Media Coverage
      </h2>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-grid"
        role="list"
        aria-label="Media coverage grid"
      >
        {items.map((item, index) => (
          <div key={item.id} role="listitem">
            <MediaCard
              {...item}
              index={index}
              onEdit={setSelectedProject}
            />
          </div>
        ))}
      </motion.div>

      <EditProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onSave={handleSave}
      />
    </section>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useSession } from 'next-auth/react';
import MediaCard, { MediaCardProps } from './MediaCard';
import VideoPlayerModal from './VideoPlayerModal';
import EditProjectModal from './EditProjectModal';
import IngestEventModal from './IngestEventModal';

interface MediaGridProps {
  filters?: Record<string, string>;
  searchQuery?: string;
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

export default function MediaGrid({ filters = {}, searchQuery = '' }: MediaGridProps) {
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
  const canEdit = userRole === 'ADMIN' || userRole === 'EDITOR';
  const [items, setItems] = useState<MediaCardProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<MediaCardProps | null>(null);
  const [ingestProject, setIngestProject] = useState<MediaCardProps | null>(null);
  const [playingVideo, setPlayingVideo] = useState<{ url: string; title: string; mimeType?: string; autoPlay?: boolean } | null>(null);

  const handleDownload = useCallback(async (item: MediaCardProps) => {
    try {
      const downloadUrl = item.jellyfinDownloadUrl || item.streamUrl;
      if (!downloadUrl) return;

      const response = await fetch(downloadUrl);
      if (!response.ok) throw new Error('Failed to fetch video');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${item.client} - ${item.brand}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download video');
    }
  }, []);

  const handleClear = useCallback(async (item: MediaCardProps) => {
    const confirmed = window.confirm(`Remove video and thumbnail for "${item.client} - ${item.brand}"? This cannot be undone.`);
    if (!confirmed) return;

    try {
      const videoId = item.videoId || item.id;
      const response = await fetch(`/api/videos/${videoId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Failed to remove video (${response.status})`);
      }

      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? { ...i, videoId: undefined, streamUrl: '', thumbnailUrl: '' }
            : i
        )
      );
    } catch (error) {
      console.error('Clear error:', error);
      alert(error instanceof Error ? error.message : 'Failed to remove video');
    }
  }, []);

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
        if (filters.Client) url.searchParams.set('client', filters.Client);
        if (searchQuery) url.searchParams.set('client', searchQuery);
        if (filters.date) url.searchParams.set('date', filters.date);
        if (filters.dateRangeStart) url.searchParams.set('dateRangeStart', filters.dateRangeStart);
        if (filters.dateRangeEnd) url.searchParams.set('dateRangeEnd', filters.dateRangeEnd);

        const [projectsRes, videosRes] = await Promise.all([
          fetch(url.toString(), { cache: 'no-store' }),
          fetch('/api/videos', { cache: 'no-store' }),
        ]);

        if (!projectsRes.ok) throw new Error('Failed to load projects');

        const data = await projectsRes.json();
        const videosData = videosRes.ok ? await videosRes.json() : { videos: [] };
        const videos = videosData.videos || [];

        const videosByProjectId = new Map<string, any>();
        for (const video of videos) {
          if (video.projectId) {
            videosByProjectId.set(video.projectId, video);
          }
        }

        if (!cancelled) {
          const projects: MediaCardProps[] = [];
          for (const year of Object.keys(data.projects || {})) {
            for (const project of data.projects[year]) {
              const video = videosByProjectId.get(project.id);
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
                streamUrl: video?.streamUrl || video?.url || '',
                thumbnailUrl: video?.thumbnailUrl || '',
                videoMimeType: video?.contentType || video?.mimeType || 'video/mp4',
                videoId: video?.id,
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

  const handleSave = async (updatedProject: MediaCardProps) => {
    setItems(prev => prev.map(item => item.id === updatedProject.id ? updatedProject : item));
    setEditingProject(null);
    setIngestProject(null);

    try {
      const url = new URL('/api/projects', window.location.origin);
      const year = filters.Year || '2026';
      if (year) url.searchParams.set('year', year);
      if (filters.Month) url.searchParams.set('month', filters.Month);
      if (filters.Quality) url.searchParams.set('quality', filters.Quality);
      if (filters.Venue) url.searchParams.set('venue', filters.Venue);
      if (filters.Supplier) url.searchParams.set('supplier', filters.Supplier);
      if (searchQuery) url.searchParams.set('client', searchQuery);
      if (filters.date) url.searchParams.set('date', filters.date);
      if (filters.dateRangeStart) url.searchParams.set('dateRangeStart', filters.dateRangeStart);
      if (filters.dateRangeEnd) url.searchParams.set('dateRangeEnd', filters.dateRangeEnd);

      const [projectsRes, videosRes] = await Promise.all([
        fetch(url.toString(), { cache: 'no-store' }),
        fetch('/api/videos', { cache: 'no-store' }),
      ]);

      if (!projectsRes.ok) throw new Error('Failed to reload projects');

      const data = await projectsRes.json();
      const videosData = videosRes.ok ? await videosRes.json() : { videos: [] };
      const videos = videosData.videos || [];

      const videosByProjectId = new Map<string, any>();
      for (const video of videos) {
        if (video.projectId) {
          videosByProjectId.set(video.projectId, video);
        }
      }

      const projects: MediaCardProps[] = [];
      for (const year of Object.keys(data.projects || {})) {
        for (const project of data.projects[year]) {
          const video = videosByProjectId.get(project.id);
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
            streamUrl: video?.streamUrl || video?.url || '',
            thumbnailUrl: video?.thumbnailUrl || '',
            videoMimeType: video?.contentType || video?.mimeType || 'video/mp4',
            videoId: video?.id,
          });
        }
      }

      setItems(projects);
    } catch (err) {
      console.error('Failed to reload projects after save:', err);
    }
  };

  const handleIngest = useCallback((item: MediaCardProps) => {
    setIngestProject(item);
  }, []);

  const handleEdit = useCallback((item: MediaCardProps) => {
    setEditingProject(item);
  }, []);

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
      <div className="max-h-[calc(100vh-220px)] overflow-y-auto pr-1 custom-scrollbar">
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
                userRole={userRole}
                onIngest={canEdit ? handleIngest : undefined}
                onEdit={canEdit ? handleEdit : undefined}
                onPlayVideo={(url, title, mimeType, autoPlay) => setPlayingVideo({ url, title, mimeType, autoPlay })}
                onDownload={handleDownload}
                onClear={canEdit ? handleClear : undefined}
              />
            </div>
          ))}
        </motion.div>
      </div>

      <EditProjectModal
        project={editingProject}
        onClose={() => setEditingProject(null)}
        onSave={handleSave}
      />

      <IngestEventModal
        project={ingestProject}
        onClose={() => setIngestProject(null)}
        onSave={handleSave}
      />

      {playingVideo && (
        <VideoPlayerModal
          isOpen={!!playingVideo}
          onClose={() => setPlayingVideo(null)}
          videoUrl={playingVideo.url}
          title={playingVideo.title}
          autoPlay={playingVideo.autoPlay}
          useVideoJs={/\/Videos\/.*\/stream/.test(playingVideo.url)}
        />
      )}
    </section>
  );
}

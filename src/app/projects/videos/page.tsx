'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import VideoPlayerModal from '@/components/media/VideoPlayerModal';
import { generateVideoThumbnail } from '@/lib/video-thumbnail';

interface VideoItem {
  id: string;
  title: string;
  client: string;
  brand: string;
  streamUrl: string;
  thumbnailUrl?: string;
  videoMimeType?: string;
  createdAt: string;
}

export default function ProjectVideosPage() {
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role as 'ADMIN' | 'EDITOR' | 'VIEWER' | undefined;
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'browse' | 'create-thumbnail'>('browse');
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [playingVideo, setPlayingVideo] = useState<{ url: string; title: string; mimeType?: string } | null>(null);

  // Thumbnail creation state
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailObjectUrl, setThumbnailObjectUrl] = useState<string>('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [isGeneratingThumbnail, setIsGeneratingThumbnail] = useState(false);
  const [thumbnailError, setThumbnailError] = useState<string | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [isSavingThumbnail, setIsSavingThumbnail] = useState(false);

  const loadVideos = useCallback(async () => {
    try {
      const [projectsRes, videosRes] = await Promise.all([
        fetch('/api/projects', { cache: 'no-store' }),
        fetch('/api/videos', { cache: 'no-store' }),
      ]);

      if (!projectsRes.ok) throw new Error('Failed to load projects');

      const projectsData = await projectsRes.json();
      const videosData = videosRes.ok ? await videosRes.json() : { videos: [] };

      const videosByProjectId = new Map<string, any>();
      for (const video of videosData.videos || []) {
        if (video.projectId) {
          videosByProjectId.set(video.projectId, video);
        }
      }

      const videoItems: VideoItem[] = [];
      for (const year of Object.keys(projectsData.projects || {})) {
        for (const project of projectsData.projects[year]) {
          const video = videosByProjectId.get(project.id);
          if (video?.streamUrl) {
            videoItems.push({
              id: project.id,
              title: project.brandProjectCode || project.client,
              client: project.client,
              brand: project.brandProjectCode || '',
              streamUrl: video.streamUrl || video.url || '',
              thumbnailUrl: video.thumbnailUrl || '',
              videoMimeType: video.contentType || video.mimeType || 'video/mp4',
              createdAt: video.createdAt || '',
            });
          }
        }
      }

      setVideos(videoItems);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  // Thumbnail generation effect
  useEffect(() => {
    if (!thumbnailFile) {
      if (thumbnailObjectUrl) {
        URL.revokeObjectURL(thumbnailObjectUrl);
      }
      setThumbnailObjectUrl('');
      setThumbnailUrl('');
      return;
    }

    const objectUrl = URL.createObjectURL(thumbnailFile);
    setThumbnailObjectUrl(objectUrl);

    let cancelled = false;
    setIsGeneratingThumbnail(true);
    setThumbnailError(null);

    generateVideoThumbnail(thumbnailFile)
      .then((dataUrl) => {
        if (!cancelled) {
          setThumbnailUrl(dataUrl);
        }
      })
      .catch((err) => {
        console.error('Thumbnail generation failed:', err);
        if (!cancelled) {
          setThumbnailError(err instanceof Error ? err.message : 'Thumbnail generation failed');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsGeneratingThumbnail(false);
        }
      });

    return () => {
      cancelled = true;
      URL.revokeObjectURL(objectUrl);
    };
  }, [thumbnailFile]);

  const handleDownload = async (video: VideoItem) => {
    if (!video.streamUrl) return;

    try {
      const response = await fetch(video.streamUrl);
      if (!response.ok) throw new Error('Failed to fetch video');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${video.client} - ${video.brand}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download video');
    }
  };

  const handleSaveThumbnail = async () => {
    if (!thumbnailUrl || !selectedVideoId) {
      alert('Please select a video and generate a thumbnail first');
      return;
    }

    setIsSavingThumbnail(true);
    try {
      const response = await fetch(`/api/videos/${selectedVideoId}/thumbnail`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dataUrl: thumbnailUrl }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save thumbnail');
      }

      await response.json();
      alert('Thumbnail saved successfully!');
      
      // Refresh videos list
      await loadVideos();
    } catch (error) {
      console.error('Save thumbnail error:', error);
      alert(error instanceof Error ? error.message : 'Failed to save thumbnail');
    } finally {
      setIsSavingThumbnail(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="font-label-caps text-label-caps text-on-surface-variant">[LOADING...]</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="font-body-sm text-body-sm text-error">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="border-b border-outline-variant">
        <div className="flex">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`px-4 py-2 font-label-caps text-label-caps transition-colors ${
              activeTab === 'browse'
                ? 'border-b-2 border-primary text-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Browse Videos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('create-thumbnail')}
            className={`px-4 py-2 font-label-caps text-label-caps transition-colors ${
              activeTab === 'create-thumbnail'
                ? 'border-b-2 border-primary text-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Create Thumbnail
          </button>
        </div>
      </div>

      {activeTab === 'browse' && (
        <div>
          {videos.length === 0 ? (
            <div className="text-center py-12">
              <p className="font-body-sm text-body-sm text-on-surface-variant">No videos found. Upload a video to a project first.</p>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-grid"
            >
              {videos.map((video, index) => (
                <motion.div
                  key={video.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.25 }}
                  className="bg-surface-container-lowest border border-outline-variant rounded-DEFAULT overflow-hidden hover:border-primary transition-colors cursor-pointer flex flex-col"
                  onClick={() => setSelectedVideo(video)}
                >
                  <div className="aspect-video relative overflow-hidden bg-surface-container group">
                    {video.thumbnailUrl ? (
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-surface-container text-on-surface-variant">
                        <span className="font-label-caps text-label-caps">No Preview</span>
                      </div>
                    )}
                    <div className="absolute top-2 right-2 bg-primary/90 backdrop-blur-sm px-2 py-1 rounded border border-primary/50">
                      <span className="font-label-caps text-label-caps text-on-primary">HAS VIDEO</span>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center border border-white/30">
                        <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  <div className="p-3 border-t border-outline-variant flex-1 flex flex-col justify-between">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-body-sm text-body-sm font-bold text-primary truncate">{video.client}</h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant truncate">{video.brand}</p>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPlayingVideo({ url: video.streamUrl, title: video.title, mimeType: video.videoMimeType });
                        }}
                        className="flex-1 px-3 py-1.5 bg-primary text-on-primary rounded-DEFAULT font-body-xs text-body-xs hover:opacity-90 transition-opacity"
                      >
                        Play
                      </button>
                      {(userRole === 'ADMIN' || userRole === 'EDITOR') && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownload(video);
                          }}
                          className="flex-1 px-3 py-1.5 border border-outline-variant text-on-surface-variant rounded-DEFAULT font-body-xs text-body-xs hover:bg-surface-container-low transition-colors"
                        >
                          Download
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      )}

      {activeTab === 'create-thumbnail' && (
        <div className="space-y-4">
          <div>
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
              Select Video for Thumbnail
            </label>
            <select
              value={selectedVideoId}
              onChange={(e) => setSelectedVideoId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface"
            >
              <option value="">-- Select a video --</option>
              {videos.map((video) => (
                <option key={video.id} value={video.id}>
                  {video.client} - {video.brand}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
              Select Video File for Thumbnail
            </label>
            <div className="border-2 border-dashed border-outline-variant rounded-lg p-6 text-center hover:border-primary transition-colors">
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                className="hidden"
                id="thumbnail-video-upload"
              />
              <label htmlFor="thumbnail-video-upload" className="cursor-pointer">
                <svg className="w-12 h-12 text-on-surface-variant mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {thumbnailFile ? thumbnailFile.name : 'Browse for video'}
                </span>
              </label>
              {thumbnailObjectUrl && (
                <div className="mt-4">
                  <video
                    src={thumbnailObjectUrl}
                    controls
                    className="w-full max-h-40 rounded-DEFAULT"
                  >
                    Your browser does not support the video tag.
                  </video>
                  {isGeneratingThumbnail && (
                    <p className="font-body-xs text-body-xs text-on-surface-variant mt-1">
                      Generating thumbnail...
                    </p>
                  )}
                  {thumbnailUrl && !isGeneratingThumbnail && (
                    <div className="mt-2">
                      <p className="font-body-xs text-body-xs text-on-surface-variant mb-1">
                        Thumbnail ready
                      </p>
                      <img
                        src={thumbnailUrl}
                        alt="Video thumbnail"
                        className="w-32 h-24 object-cover rounded border border-outline-variant"
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = thumbnailUrl;
                            link.download = `thumbnail-${Date.now()}.png`;
                            link.click();
                          }}
                          className="px-3 py-1.5 border border-outline-variant text-on-surface-variant rounded-DEFAULT font-body-xs text-body-xs hover:bg-surface-container-low transition-colors"
                        >
                          Download Thumbnail
                        </button>
                        <button
                          onClick={handleSaveThumbnail}
                          disabled={!selectedVideoId || isSavingThumbnail}
                          className="px-3 py-1.5 bg-primary text-on-primary rounded-DEFAULT font-body-xs text-body-xs hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isSavingThumbnail ? 'Saving...' : 'Save to Browse'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {thumbnailError && (
                <p className="font-body-sm text-body-sm text-error mt-2">{thumbnailError}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedVideo && (
        <VideoPlayerModal
          isOpen={!!selectedVideo}
          onClose={() => setSelectedVideo(null)}
          videoUrl={selectedVideo.streamUrl}
          title={selectedVideo.title}
          
        />
      )}

      {playingVideo && (
        <VideoPlayerModal
          isOpen={!!playingVideo}
          onClose={() => setPlayingVideo(null)}
          videoUrl={playingVideo.url}
          title={playingVideo.title}
          
        />
      )}
    </div>
  );
}

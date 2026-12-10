'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import type { MediaCardProps } from './MediaCard';

export interface EditProjectModalProps {
  project: MediaCardProps | null;
  onClose: () => void;
  onSave: (project: MediaCardProps) => void;
}

export default function EditProjectModal({ project, onClose, onSave }: EditProjectModalProps) {
  const [client, setClient] = useState('');
  const [brand, setBrand] = useState('');
  const [replacingVideo, setReplacingVideo] = useState(false);
  const [replaceVideoFile, setReplaceVideoFile] = useState<File | null>(null);
  const [replaceVideoUrl, setReplaceVideoUrl] = useState<string | null>(null);
  const [replaceThumbCanvasUrl, setReplaceThumbCanvasUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const replaceObjectUrlRef = useRef<string | null>(null);
  const replaceThumbVideoRef = useRef<HTMLVideoElement | null>(null);

  const revokeReplaceObjectUrl = useCallback(() => {
    if (replaceObjectUrlRef.current) {
      URL.revokeObjectURL(replaceObjectUrlRef.current);
      replaceObjectUrlRef.current = null;
    }
  }, []);

  const captureReplaceThumbnail = useCallback(() => {
    if (!replaceVideoUrl || !replaceThumbVideoRef.current) return;

    const video = replaceThumbVideoRef.current;
    const width = 640;
    const height = Math.round((video.videoHeight / video.videoWidth) * width);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setReplaceThumbCanvasUrl(dataUrl);
  }, [replaceVideoUrl]);

  useEffect(() => {
    if (project) {
      setClient(project.client);
      setBrand(project.brand);
      setReplacingVideo(false);
      setReplaceVideoFile(null);
      setReplaceVideoUrl(null);
      setReplaceThumbCanvasUrl(null);
      setUploadProgress(0);
      revokeReplaceObjectUrl();
    }
  }, [project, revokeReplaceObjectUrl]);

  const handleEditThumbnailFromExisting = useCallback(() => {
    if (!project?.streamUrl) return;
    revokeReplaceObjectUrl();
    setReplaceVideoFile(null);
    setReplaceVideoUrl(project.streamUrl);
    setReplaceThumbCanvasUrl(null);
    setReplacingVideo(true);
  }, [project, revokeReplaceObjectUrl]);

  const handleReplaceVideo = useCallback(async () => {
    try {
      const [fileHandle] = await (window as any).showOpenFilePicker({
        types: [
          {
            description: 'Video Files',
            accept: {
              'video/*': ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v'],
            },
          },
        ],
        multiple: false,
      });

      const file = await fileHandle.getFile();
      revokeReplaceObjectUrl();
      const objectUrl = URL.createObjectURL(file);
      replaceObjectUrlRef.current = objectUrl;
      setReplaceVideoFile(file);
      setReplaceVideoUrl(objectUrl);
      setReplaceThumbCanvasUrl(null);
      setReplacingVideo(true);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Failed to pick replacement video:', err);
        alert('Failed to select replacement video');
      }
    }
  }, [revokeReplaceObjectUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;

    try {
      const projectUpdateRes = await fetch('/api/projects', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: project.id, client, brandProjectCode: brand }),
      });

      if (!projectUpdateRes.ok) {
        const err = await projectUpdateRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to update project (${projectUpdateRes.status})`);
      }

      let streamUrl = project.streamUrl || '';
      let videoMimeType = project.videoMimeType || 'video/mp4';
      let uploadedVideoId: string | undefined;

      if (replaceVideoFile) {
        const formData = new FormData();
        formData.append('file', replaceVideoFile);
        formData.append('title', `${client} - ${brand}`);
        formData.append('projectId', project.id);
        formData.append('client', client);
        formData.append('brand', brand);

        const xhr = new XMLHttpRequest();
        const uploadResult = await new Promise<{ streamUrl: string; mimeType?: string; id?: string; jellyfinItemId?: string | null; jellyfinDownloadUrl?: string | null; jellyfinStreamUrl?: string | null }>((resolve, reject) => {
          const timeout = setTimeout(() => {
            xhr.abort();
            setUploadProgress(0);
            reject(new Error('Upload timed out. Please try again with a smaller file or check your connection.'));
          }, 5 * 60 * 1000);

          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              setUploadProgress(Math.round((event.loaded / event.total) * 100));
            }
          };

          xhr.onload = () => {
            clearTimeout(timeout);
            setUploadProgress(0);
            const status = xhr.status;
            if (status >= 200 && status < 300) {
              try {
                const response = JSON.parse(xhr.responseText);
                resolve({
                  streamUrl: response.video?.streamUrl || response.streamUrl || '',
                  mimeType: response.video?.contentType || 'video/mp4',
                  id: response.video?.id,
                  jellyfinItemId: response.video?.jellyfinItemId || null,
                  jellyfinDownloadUrl: response.video?.jellyfinDownloadUrl || null,
                  jellyfinStreamUrl: response.video?.jellyfinStreamUrl || null,
                });
              } catch {
                reject(new Error('Invalid response from server'));
              }
            } else {
              let errorMessage = `Upload failed (${status})`;
              try {
                const response = JSON.parse(xhr.responseText);
                const serverError = response?.error;
                if (typeof serverError === 'string' && serverError.trim()) {
                  errorMessage = serverError;
                }
              } catch {
                const responseText = xhr.responseText;
                if (typeof responseText === 'string' && responseText.trim()) {
                  errorMessage = responseText;
                }
              }
              reject(new Error(String(errorMessage)));
            }
          };

          xhr.onerror = () => {
            clearTimeout(timeout);
            setUploadProgress(0);
            reject(new Error('Network error during upload'));
          };

          xhr.ontimeout = () => {
            clearTimeout(timeout);
            setUploadProgress(0);
            reject(new Error('Upload timed out. Please try again.'));
          };

          xhr.open('POST', '/api/videos');
          xhr.timeout = 5 * 60 * 1000;
          xhr.send(formData);
        });

        streamUrl = uploadResult.jellyfinStreamUrl || uploadResult.jellyfinDownloadUrl || uploadResult.streamUrl;
        if (uploadResult.mimeType) {
          videoMimeType = uploadResult.mimeType;
        }
        uploadedVideoId = uploadResult.id;
      }

      const targetVideoId = uploadedVideoId || project.videoId;

      if (targetVideoId && streamUrl && !streamUrl.startsWith('blob:')) {
        try {
          await fetch(`/api/videos/${targetVideoId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ streamUrl, contentType: videoMimeType }),
          });
        } catch (persistError) {
          console.error('Failed to persist video URL:', persistError);
        }
      }

      let thumbnailUrl = project.thumbnailUrl || '';
      if (replaceThumbCanvasUrl && targetVideoId) {
        try {
const thumbDate = project?.date || new Date().toISOString().slice(0, 10);
            const thumbFilename = `${client || 'client'}_${project?.venue || 'venue'}_${thumbDate}.jpg`;
            const thumbRes = await fetch(`/api/videos/${targetVideoId}/thumbnail`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ dataUrl: replaceThumbCanvasUrl, filename: thumbFilename }),
            });

          if (thumbRes.ok) {
            const thumbData = await thumbRes.json();
            if (thumbData.thumbnailUrl) {
              thumbnailUrl = thumbData.thumbnailUrl;
            }
          }
        } catch (err) {
          console.error('Failed to upload thumbnail:', err);
        }
      }

      onSave({
        ...project,
        client,
        brand,
        streamUrl,
        videoMimeType,
        thumbnailUrl: thumbnailUrl || project.thumbnailUrl || '',
        videoId: targetVideoId,
      });

      onClose();
    } catch (error) {
      console.error('Save error:', error);
      const message = error instanceof Error ? error.message : 'Failed to save video';
      alert(message);
    }
  };

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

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
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              </div>

            {project.streamUrl && (
              <div>
                <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                  Current Video Source
                </label>
                <div className="p-3 bg-surface-container-lowest border border-outline-variant rounded-DEFAULT">
                  <code className="font-body-sm text-body-sm text-primary break-all">
                    {project.streamUrl}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={handleEditThumbnailFromExisting}
                  className="mt-2 px-4 py-2 border border-outline-variant text-on-surface-variant rounded-DEFAULT font-body-sm text-body-sm hover:bg-surface-container-low transition-colors"
                >
                  Edit Thumbnail from Current Video
                </button>
              </div>
            )}

            <div>
              <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                Replace Video
              </label>
              <div className="border-2 border-dashed border-outline-variant rounded-lg p-4">
                {!replacingVideo ? (
                  <button
                    type="button"
                    onClick={handleReplaceVideo}
                    className="w-full py-2 px-4 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container-low transition-colors"
                  >
                    Select New Video File
                  </button>
                 ) : (
                  <div className="space-y-3">
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      New video selected: {replaceVideoFile?.name}
                    </p>
                    {replaceVideoUrl && (
                      <video
                        ref={replaceThumbVideoRef}
                        controls
                        className="w-full max-h-64 bg-black rounded"
                        onLoadedMetadata={() => {
                          captureReplaceThumbnail();
                        }}
                        onTimeUpdate={() => {
                          if (replaceThumbVideoRef.current) {
                            const video = replaceThumbVideoRef.current;
                            if (video.videoWidth && video.videoHeight) {
                              const width = 640;
                              const height = Math.round((video.videoHeight / video.videoWidth) * width);
                              const canvas = document.createElement('canvas');
                              canvas.width = width;
                              canvas.height = height;
                              const ctx = canvas.getContext('2d');
                              if (ctx) {
                                ctx.drawImage(video, 0, 0, width, height);
                                setReplaceThumbCanvasUrl(canvas.toDataURL('image/jpeg', 0.9));
                              }
                            }
                          }
                        }}
                      />
                    )}
                    {replaceThumbCanvasUrl && (
                      <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 space-y-3">
                        <h4 className="font-label-caps text-label-caps text-primary">Thumbnail Preview</h4>
                        <img
                          src={replaceThumbCanvasUrl}
                          alt="Thumbnail"
                          className="w-full max-h-64 object-contain rounded border border-outline-variant"
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setReplacingVideo(false);
                        setReplaceVideoFile(null);
                        setReplaceVideoUrl(null);
                        setReplaceThumbCanvasUrl(null);
                        revokeReplaceObjectUrl();
                      }}
                      className="px-4 py-2 border border-outline-variant text-on-surface-variant rounded-DEFAULT font-body-sm text-body-sm hover:bg-surface-container-low transition-colors"
                    >
                      Cancel Replacement
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {uploadProgress > 0 && (
            <div className="px-4">
              <div className="w-full bg-surface-container-lowest border border-outline-variant rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="font-body-xs text-body-xs text-on-surface-variant mt-1 text-right">
                {uploadProgress}%
              </p>
            </div>
          )}

          <div className="flex justify-end gap-3 p-4 border-t border-outline-variant shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container-low transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save
            </button>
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

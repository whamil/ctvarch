'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import type { MediaCardProps } from './MediaCard';

export interface IngestEventModalProps {
  project: MediaCardProps | null;
  onClose: () => void;
  onSave: (project: MediaCardProps) => void;
}

export default function IngestEventModal({ project, onClose, onSave }: IngestEventModalProps) {
  const [thumbVideoFile, setThumbVideoFile] = useState<File | null>(null);
  const [thumbVideoUrl, setThumbVideoUrl] = useState<string | null>(null);
  const [thumbCurrentTime, setThumbCurrentTime] = useState(0);
  const [thumbDuration, setThumbDuration] = useState(0);
  const [thumbReady, setThumbReady] = useState(false);
  const [thumbLoading, setThumbLoading] = useState(false);
  const [thumbCanvasUrl, setThumbCanvasUrl] = useState<string | null>(null);
  const [thumbGenerating, setThumbGenerating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [thumbError, setThumbError] = useState<string | null>(null);
  const [thumbSuccess, setThumbSuccess] = useState<string | null>(null);
  const thumbObjectUrlRef = useRef<string | null>(null);
  const thumbVideoRef = useRef<HTMLVideoElement | null>(null);
  const thumbVideoFileHandleRef = useRef<FileSystemFileHandle | null>(null);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

  const revokeThumbObjectUrl = useCallback(() => {
    if (thumbObjectUrlRef.current) {
      URL.revokeObjectURL(thumbObjectUrlRef.current);
      thumbObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (project) {
      setThumbVideoFile(null);
      setThumbVideoUrl(null);
      setThumbCanvasUrl(null);
      setThumbError(null);
      setThumbSuccess(null);
      setThumbCurrentTime(0);
      setThumbDuration(0);
      setThumbReady(false);
      setThumbLoading(false);
      setUploadProgress(0);
      revokeThumbObjectUrl();
    }
  }, [project, revokeThumbObjectUrl]);

  const isValidVideoSource = (source: string): boolean => {
    if (!source) return false;
    if (source.startsWith('blob:')) return true;
    if (source.startsWith('http://') || source.startsWith('https://')) return true;
    if (source.startsWith('file://')) return true;
    return false;
  };

  useEffect(() => {
    if (!project) return;

    const source = project.streamUrl || '';

    if (!isValidVideoSource(source) || source === thumbVideoUrl) return;

    revokeThumbObjectUrl();
  }, [project, thumbVideoUrl, revokeThumbObjectUrl, isValidVideoSource]);

  const handlePickVideoFile = useCallback(async () => {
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

      const testVideo = document.createElement('video');
      testVideo.preload = 'metadata';
      const mimeType = file.type || `video/${file.name.split('.').pop() || 'mp4'}`;
      const canPlay = testVideo.canPlayType(mimeType);

      if (canPlay === '') {
        setThumbError(
          `This video format (${mimeType}) is not supported by your browser for preview. ` +
          `Please use MP4/H.264 for thumbnail preview.`
        );
        setThumbLoading(false);
        return;
      }

      thumbVideoFileHandleRef.current = fileHandle;

      setThumbVideoFile(file);
      setThumbCanvasUrl(null);
      setThumbError(null);
      setThumbSuccess(null);
      setThumbReady(false);
      setThumbLoading(true);
      setThumbCurrentTime(0);
      setThumbDuration(0);
      revokeThumbObjectUrl();

      const objectUrl = URL.createObjectURL(file);
      thumbObjectUrlRef.current = objectUrl;
      setThumbVideoUrl(objectUrl);

    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Failed to pick video file:', err);
        setThumbError('Failed to select video file');
      }
    }
  }, [revokeThumbObjectUrl]);

  const handleCaptureAndSaveThumbnail = useCallback(async () => {
    if (!project || !thumbVideoRef.current || !thumbVideoUrl || !thumbReady) return;

    const video = thumbVideoRef.current;

    setThumbGenerating(true);
    setThumbError(null);
    setThumbSuccess(null);

    try {
      const width = 640;
      const height = Math.round((video.videoHeight / video.videoWidth) * width);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setThumbError('Canvas not supported');
        setThumbGenerating(false);
        return;
      }

      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const blob = dataUrlToBlob(dataUrl);

const thumbDate = project?.date || new Date().toISOString().slice(0, 10);
            const thumbFilename = `${project?.client || 'client'}_${project?.venue || 'venue'}_${thumbDate}.jpg`;
            const thumbHandle = await (window as any).showSaveFilePicker({
              suggestedName: thumbFilename,
        types: [
          {
            description: 'Image Files',
            accept: {
              'image/jpeg': ['.jpg', '.jpeg'],
              'image/png': ['.png'],
            },
          },
        ],
      });

      const writable = await thumbHandle.createWritable();
      await writable.write(blob);
      await writable.close();

      let savedStreamUrl = project.streamUrl || '';
      let savedThumbnailUrl = project.thumbnailUrl || '';
      let savedVideoId = project.videoId;

      if (thumbVideoFile) {
        const formData = new FormData();
        formData.append('file', thumbVideoFile);
        formData.append('title', `${project.client} - ${project.brand}`);
        formData.append('projectId', project.id);
        formData.append('client', project.client);
        formData.append('brand', project.brand);

        const uploadResult = await new Promise<{ streamUrl: string; id?: string; thumbnailUrl?: string }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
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
                  id: response.video?.id,
                  thumbnailUrl: response.video?.thumbnailUrl,
                });
              } catch {
                reject(new Error('Invalid response from server'));
              }
            } else {
              let message = `Upload failed (${status})`;
              try {
                const response = JSON.parse(xhr.responseText);
                const serverError = response?.error;
                if (typeof serverError === 'string' && serverError.trim()) {
                  message = serverError;
                }
              } catch {
                const text = xhr.responseText;
                if (typeof text === 'string' && text.trim()) {
                  message = text;
                }
              }
              reject(new Error(message));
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

        savedStreamUrl = uploadResult.streamUrl || savedStreamUrl;
        savedVideoId = uploadResult.id || savedVideoId;

        if (dataUrl) {
          try {
            const thumbDate = project?.date || new Date().toISOString().slice(0, 10);
            const thumbFilename = `${project?.client || 'client'}_${project?.venue || 'venue'}_${thumbDate}.jpg`;
            const thumbRes = await fetch(`/api/videos/${savedVideoId}/thumbnail`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ dataUrl, filename: thumbFilename }),
            });

            if (thumbRes.ok) {
              const thumbData = await thumbRes.json();
              if (thumbData.thumbnailUrl) {
                savedThumbnailUrl = thumbData.thumbnailUrl;
              }
            }
          } catch (err) {
            console.error('Failed to upload thumbnail:', err);
          }
        } else if (uploadResult.thumbnailUrl) {
          savedThumbnailUrl = uploadResult.thumbnailUrl;
        }
      }

      onSave({
        ...project,
        thumbnailUrl: savedThumbnailUrl,
        streamUrl: savedStreamUrl,
        videoId: savedVideoId,
      });

      setThumbSuccess('Thumbnail captured and saved successfully!');
      setTimeout(() => setThumbSuccess(null), 3000);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Failed to capture and save thumbnail:', err);
        setThumbError('Failed to capture and save thumbnail');
      }
    } finally {
      setThumbGenerating(false);
    }
  }, [thumbVideoUrl, thumbReady, project, onSave, thumbVideoFile]);

  const handleThumbDownload = useCallback(() => {
    const thumbDate = project?.date || new Date().toISOString().slice(0, 10);
    const thumbFilename = `${project?.client || 'client'}_${project?.venue || 'venue'}_${thumbDate}.png`;
    if (!thumbCanvasUrl) return;
    const link = document.createElement('a');
    link.href = thumbCanvasUrl;
    link.download = thumbFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [thumbCanvasUrl, project]);

  const handleThumbFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setThumbCanvasUrl(dataUrl);
      setThumbError(null);
      setThumbSuccess(null);
    };
    reader.onerror = () => setThumbError('Failed to read thumbnail file');
    reader.readAsDataURL(file);
  }, []);

  const handleSaveProject = useCallback(async () => {
    if (!project) return;

    try {
      onSave({
        ...project,
        streamUrl: thumbVideoUrl || project.streamUrl || '',
        thumbnailUrl: project.thumbnailUrl || '',
      });
      onClose();
    } catch (error) {
      console.error('Save error:', error);
      const message = error instanceof Error ? error.message : 'Failed to save project';
      alert(message);
    }
  }, [project, onSave, thumbVideoUrl]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  function dataUrlToBlob(dataUrl: string): Blob {
    const [header, base64Data] = dataUrl.split(',');
    const mimeType = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
    const byteString = atob(base64Data);
    const arrayBuffer = new ArrayBuffer(byteString.length);
    const uint8Array = new Uint8Array(arrayBuffer);
    for (let i = 0; i < byteString.length; i++) {
      uint8Array[i] = byteString.charCodeAt(i);
    }
    return new Blob([arrayBuffer], { type: mimeType });
  }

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
          <h3 className="font-headline-sm text-headline-sm text-primary">Ingest Event</h3>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-4">
          <div>
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
              Video Input
            </label>
            <div className="border-2 border-dashed border-outline-variant rounded-lg p-6 text-center hover:border-primary transition-colors">
              <button
                type="button"
                onClick={handlePickVideoFile}
                className="cursor-pointer inline-flex flex-col items-center"
              >
                <svg className="w-12 h-12 text-on-surface-variant mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {thumbVideoFile ? thumbVideoFile.name : 'Select a video to capture thumbnail'}
                </span>
              </button>
              <p className="font-body-xs text-body-xs text-on-surface-variant mt-2">
                Select a video file, then capture and save a thumbnail.
              </p>
            </div>

          </div>

          {thumbGenerating && (
            <div className="w-full">
              <div className="w-full bg-surface-container-lowest border border-outline-variant rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="font-body-xs text-body-xs text-on-surface-variant mt-1 text-right">
                {uploadProgress > 0 ? `${uploadProgress}%` : 'Processing...'}
              </p>
            </div>
          )}

          {thumbVideoUrl && (
            <div className="space-y-3">
              <div className="bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden relative">
                <video
                  ref={thumbVideoRef}
                  src={thumbVideoUrl}
                  controls
                  className="w-full max-h-64 bg-black"
                  onLoadedMetadata={() => {
                    if (thumbVideoRef.current) {
                      const video = thumbVideoRef.current;
                      setThumbDuration(video.duration || 0);
                      setThumbReady(!!(video.videoWidth && video.videoHeight));
                      setThumbLoading(false);
                    }
                  }}
                  onCanPlay={() => {
                    setThumbLoading(false);
                  }}
                  onWaiting={() => {
                    setThumbLoading(true);
                  }}
                  onError={() => {
                    const video = thumbVideoRef.current;
                    const mediaError = video?.error;
                    const code = mediaError?.code;
                    const message = mediaError?.message;
                    console.error('Video load error:', {
                      src: thumbVideoUrl,
                      networkState: video?.networkState,
                      readyState: video?.readyState,
                      mediaErrorCode: code ?? null,
                      mediaErrorMessage: message ?? null,
                    });
                    const friendlyMessage = message || 'The browser could not load this video source.';
                    setThumbError(`Failed to load video: ${friendlyMessage} Error code: ${code ?? 'unknown'}.`);
                    setThumbReady(false);
                    setThumbLoading(false);
                  }}
                  onTimeUpdate={() => {
                    if (thumbVideoRef.current) {
                      const video = thumbVideoRef.current;
                      setThumbCurrentTime(video.currentTime || 0);
                      // Real-time thumbnail preview of the current frame
                      if (video.videoWidth && video.videoHeight) {
                        const width = 640;
                        const height = Math.round((video.videoHeight / video.videoWidth) * width);
                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                          ctx.drawImage(video, 0, 0, width, height);
                          setThumbCanvasUrl(canvas.toDataURL('image/jpeg', 0.9));
                        }
                      }
                    }
                  }}
                >
                  Your browser does not support the video tag.
                </video>
                {thumbLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <p className="font-body-sm text-body-sm text-white">Preparing video...</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-body-xs text-body-xs text-on-surface-variant">
                  {Math.round(thumbCurrentTime)}s / {Math.round(thumbDuration)}s
                </span>
                <input
                  type="range"
                  min={0}
                  max={thumbDuration || 0}
                  step={0.1}
                  value={thumbCurrentTime}
                  onChange={(e) => {
                    const time = Number(e.target.value);
                    setThumbCurrentTime(time);
                    if (thumbVideoRef.current) {
                      thumbVideoRef.current.currentTime = time;
                    }
                  }}
                  className="flex-1 h-1 bg-outline-variant rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (thumbVideoRef.current) {
                      thumbVideoRef.current.currentTime = 0;
                    }
                    setThumbCurrentTime(0);
                  }}
                  className="px-3 py-1 border border-outline-variant rounded-DEFAULT font-body-xs text-body-xs text-on-surface-variant hover:bg-surface-container-low transition-colors"
                >
                  Reset
                </button>
              </div>

              {thumbGenerating && (
                <div className="w-full">
                  <div className="w-full bg-surface-container-lowest border border-outline-variant rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="font-body-xs text-body-xs text-on-surface-variant mt-1 text-right">
                    {uploadProgress > 0 ? `${uploadProgress}%` : 'Processing...'}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCaptureAndSaveThumbnail}
                  disabled={thumbGenerating || !thumbReady}
                  className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {thumbGenerating ? 'Capturing & Saving...' : 'Capture and Save Thumbnail'}
                </button>
                <button
                  type="button"
                  onClick={() => thumbnailInputRef.current?.click()}
                  disabled={thumbGenerating}
                  className="px-4 py-2 border border-outline-variant text-on-surface-variant rounded-DEFAULT font-body-sm text-body-sm hover:bg-surface-container-low transition-colors"
                >
                  Upload Thumbnail
                </button>
                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleThumbFileChange}
                />
              </div>
            </div>
          )}

          {thumbError && (
            <p className="font-body-sm text-body-sm text-error">{thumbError}</p>
          )}

          {thumbSuccess && (
            <p className="font-body-sm text-body-sm text-green-600">{thumbSuccess}</p>
          )}

          {(thumbCanvasUrl || project.thumbnailUrl) && (
            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 space-y-3">
              <h4 className="font-label-caps text-label-caps text-primary">Thumbnail Preview</h4>
              <img
                src={thumbCanvasUrl || project.thumbnailUrl || ''}
                alt="Thumbnail"
                className="w-full max-h-64 object-contain rounded border border-outline-variant"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleThumbDownload}
                  className="px-4 py-2 border border-outline-variant text-on-surface-variant rounded-DEFAULT font-body-sm text-body-sm hover:bg-surface-container-low transition-colors"
                >
                  Download Thumbnail
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 p-4 border-t border-outline-variant shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container-low transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveProject}
            disabled={thumbGenerating}
            className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {thumbGenerating ? 'Saving...' : 'Save Project'}
          </button>
        </div>
      </motion.div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modal, document.body);
  }

  return null;
}

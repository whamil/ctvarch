'use client';

import { useRef, useState } from 'react';

type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'not_found';

interface TranscodeTask {
  taskId: string;
  status: TaskStatus;
  progress: number;
  eta: string | null;
  preset: string;
  inputPath: string;
  outputPath: string;
  error: string | null;
  createdAt: string;
}

export default function VideoConverterPage() {
  const [task, setTask] = useState<TranscodeTask | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<number | null>(null);

  const startTranscode = async (formData: FormData) => {
    setError(null);
    setTask(null);
    setLoading(true);

    try {
      const res = await fetch('/api/tools/video-converter', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to start transcoding');
      }

      pollTask(data.taskId);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to start transcoding');
      setLoading(false);
    }
  };

  const pollTask = async (id: string) => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    intervalRef.current = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/tools/video-converter?taskId=${id}`);
        const data = await res.json();
        setTask(data);

        if (data.status === 'completed' || data.status === 'failed' || data.status === 'not_found') {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to poll transcode task:', err);
      }
    }, 1000);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    await startTranscode(formData);
  };

  return (
    <div className="mx-auto max-w-3xl p-container-padding space-y-6">
      <div>
        <h1 className="font-headline text-headline text-primary">Video Converter</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Transcode uploaded videos to web-optimized H.264 MP4 using HandBrake.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="file" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
            Video File
          </label>
          <input
            id="file"
            name="file"
            type="file"
            accept="video/*"
            required
            className="w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT"
          />
        </div>

        <div>
          <label htmlFor="preset" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
            HandBrake Preset
          </label>
          <select
            id="preset"
            name="preset"
            defaultValue="Fast 1080p30"
            className="w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT"
          >
            <option value="Fast 1080p30">Fast 1080p30</option>
            <option value="Very Fast 720p">Very Fast 720p</option>
            <option value="Very Fast 480p">Very Fast 480p</option>
            <option value="General / Fast 1080p60">General / Fast 1080p60</option>
            <option value="General / Medium 1080p">General / Medium 1080p</option>
          </select>
          <p className="font-body-xs text-body-xs text-on-surface-variant mt-1">
            Output is always MP4/H.264. Pick quality/size tradeoff here.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {loading ? 'Transcoding...' : 'Start Transcoding'}
        </button>
      </form>

      {error && (
        <div className="p-3 rounded border border-error bg-error-container">
          <p className="font-body-sm text-body-sm text-on-error-container">{error}</p>
        </div>
      )}

      {task && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-label-caps text-label-caps text-primary">Transcode Progress</p>
              <p className="font-body-xs text-body-xs text-on-surface-variant">
                Task: {task.taskId}
              </p>
            </div>
            <span className="font-body-sm text-body-sm text-primary">
              {Math.round(task.progress)}%
            </span>
          </div>

          <div className="w-full h-3 bg-surface-container-low rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${Math.min(task.progress, 100)}%` }}
            />
          </div>

          <div className="flex items-center justify-between">
            <p className="font-body-xs text-body-xs text-on-surface-variant capitalize">
              Status: {task.status.replace('_', ' ')}
            </p>
            {task.error && (
              <p className="font-body-xs text-body-xs text-error">{task.error}</p>
            )}
          </div>

          {task.status === 'completed' && task.outputPath && (
            <div className="p-3 rounded border border-outline-variant bg-surface-container-low">
              <p className="font-body-sm text-body-sm text-primary">Transcoding complete</p>
              <p className="font-body-xs text-body-xs text-on-surface-variant break-all">
                Output: {task.outputPath}
              </p>
              <a
                href={`/api/tools/video-converter/download?taskId=${task.taskId}`}
                download
                className="mt-2 inline-block px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity"
              >
                Download to local drive
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

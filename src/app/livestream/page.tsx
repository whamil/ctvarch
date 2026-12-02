'use client';

import { useEffect, useRef, useState } from 'react';
import { LiveVideoPlayer, LiveVideoSkin, Video } from '@videojs/react/live-video';
import '@videojs/react/video/skin.css';

const STORAGE_KEY = 'ctv-livestream-url';

export default function LivestreamPage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const playerRef = useRef<HTMLDivElement>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/livestream')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          const streamUrl = data.url || '';
          setUrl(streamUrl);
          setInputValue(streamUrl);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load livestream config:', err);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleApplyUrl = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setPlayerError('Please enter a stream URL.');
      return;
    }

    try {
      const res = await fetch('/api/livestream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to save stream URL');
      }
    } catch (err) {
      console.error('Failed to persist livestream URL:', err);
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, trimmed);
    }
    setUrl(trimmed);
    setPlayerError(null);
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-container-padding">
        <p className="font-body-sm text-body-sm text-on-surface-variant">Loading livestream...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-container-padding gap-4">
      <div className="w-full max-w-5xl space-y-3">
        <label htmlFor="livestream-url" className="block font-label-caps text-label-caps text-on-surface-variant">
          Stream URL
        </label>
        <div className="flex gap-2">
          <input
            id="livestream-url"
            type="url"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="http://<your_ant_media_ip>:5080/<AppName>/streams/<StreamId>.m3u8"
            className="flex-1 bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          <button
            type="button"
            onClick={handleApplyUrl}
            className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity"
          >
            Load
          </button>
        </div>
        <p className="font-body-xs text-body-xs text-on-surface-variant">
          Supports Ant Media HLS: <span className="font-mono">http://&lt;ip&gt;:5080/&lt;AppName&gt;/streams/&lt;StreamId&gt;.m3u8</span>
        </p>
        {playerError && <p className="font-body-sm text-body-sm text-error">{playerError}</p>}
      </div>

      {url ? (
        <div className="w-full max-w-5xl" ref={playerRef}>
          <LiveVideoPlayer>
            <LiveVideoSkin>
              <Video src={url} playsInline />
            </LiveVideoSkin>
          </LiveVideoPlayer>
        </div>
      ) : (
        <div className="w-full max-w-5xl">
          <p className="font-body-sm text-body-sm text-on-surface-variant">No livestream URL configured.</p>
          <p className="font-body-xs text-body-xs text-on-surface-variant">
            Set LIVESTREAM_URL in the environment or enter a stream URL above.
          </p>
        </div>
      )}
    </div>
  );
}

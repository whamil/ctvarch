'use client';

import { useState } from 'react';

export default function ClearAllVideosButton() {
  const [loading, setLoading] = useState(false);

  const handleClearAll = async () => {
    const confirmed = window.confirm('Remove ALL uploaded videos and thumbnails? This cannot be undone.');
    if (!confirmed) return;

    setLoading(true);
    try {
      const response = await fetch('/api/videos/clear', {
        method: 'POST',
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Failed to clear videos (${response.status})`);
      }

      alert('All videos and thumbnails have been removed.');
      window.location.reload();
    } catch (error) {
      console.error('Clear all error:', error);
      alert(error instanceof Error ? error.message : 'Failed to clear videos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 hover:border-primary transition-colors">
      <h3 className="font-label-caps text-label-caps text-primary">Videos</h3>
      <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Remove all uploaded videos and thumbnails.</p>
      <button
        onClick={handleClearAll}
        disabled={loading}
        className="mt-3 px-3 py-1.5 border border-outline-variant rounded-DEFAULT font-body-xs text-body-xs text-on-surface-variant hover:bg-surface-container-low transition-colors disabled:opacity-50"
      >
        {loading ? 'Clearing...' : 'Clear All Videos'}
      </button>
    </div>
  );
}

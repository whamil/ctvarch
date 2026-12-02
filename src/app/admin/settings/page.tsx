'use client';

import { useState, useEffect } from 'react';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          await res.json();
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Settings</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Loading settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Settings</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Upload folder structure is fixed.
        </p>
      </div>

      <div className="bg-surface-container-low border border-outline-variant rounded-lg p-6 space-y-6">
        <div>
          <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
            Upload Folder Structure
          </label>
          <div className="p-3 bg-surface-container-lowest border border-outline-variant rounded-DEFAULT">
            <code className="font-body-sm text-body-sm text-primary">
              /upload/year/01JAN-12DEC/client_project_code/
            </code>
          </div>
          <p className="font-body-xs text-body-xs text-on-surface-variant mt-1">
            All videos and thumbnails are automatically organized by year, month (01JAN-12DEC), client, and project code.
          </p>
        </div>

        <div>
          <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
            Jellyfin Library Root
          </label>
          <div className="p-3 bg-surface-container-lowest border border-outline-variant rounded-DEFAULT">
            <code className="font-body-sm text-body-sm text-primary">
              /media
            </code>
          </div>
          <p className="font-body-xs text-body-xs text-on-surface-variant mt-1">
            Jellyfin mounts the upload folder at /media. The library path is configured as /media in docker-compose.
          </p>
        </div>
      </div>
    </div>
  );
}

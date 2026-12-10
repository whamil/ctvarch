'use client';

import { useState, useEffect } from 'react';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiThemeLogo, setAiThemeLogo] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = await res.json();
          if (data?.settings?.aiThemeLogo !== undefined) {
            setAiThemeLogo(Boolean(data.settings.aiThemeLogo));
          }
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  const handleToggle = async () => {
    const next = !aiThemeLogo;
    setAiThemeLogo(next);
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aiThemeLogo: next }),
      });
      if (!res.ok) {
        setAiThemeLogo(!next);
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Failed to save setting');
      }
    } catch (error) {
      setAiThemeLogo(!next);
      console.error('Failed to save settings:', error);
      alert('Failed to save setting');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Settings</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Settings</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Configure upload paths, storage, and AI features.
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
            <code className="font-body-sm text-body-sm text-primary">/media</code>
          </div>
          <p className="font-body-xs text-body-xs text-on-surface-variant mt-1">
            Jellyfin mounts the upload folder at /media. The library path is configured as /media in docker-compose.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-outline-variant pt-4">
          <div>
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
              AI Auto Video Theme Logo
            </label>
            <p className="font-body-xs text-body-xs text-on-surface-variant">
              When enabled, automatically extract and apply a theme logo from uploaded videos.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggle}
            disabled={saving}
            aria-pressed={aiThemeLogo}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              aiThemeLogo ? 'bg-primary' : 'bg-surface-container-high'
            } ${saving ? 'opacity-50' : ''}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                aiThemeLogo ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="ml-2 font-body-sm text-body-sm text-on-surface-variant">
            {aiThemeLogo ? 'On' : 'Off'}
          </span>
        </div>
      </div>
    </div>
  );
}

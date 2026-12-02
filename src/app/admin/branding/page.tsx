'use client';

import { useState, useEffect } from 'react';

interface Branding {
  dashboard_title?: string;
  sidebar_title?: string;
  sidebar_subtitle?: string;
  primary_color?: string;
  font_family?: string;
  logo_url?: string;
}

export default function AdminBrandingPage() {
  const [branding, setBranding] = useState<Branding | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  useEffect(() => {
    fetch('/api/admin/branding')
      .then((res) => res.json())
      .then((data) => {
        if (data?.branding) {
          setBranding(data.branding);
          if (data.branding.logo_url) {
            setLogoPreview(data.branding.logo_url);
          }
        }
      })
      .catch((error) => {
        console.error('Failed to load branding:', error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setLogoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = async () => {
    if (!logoFile) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('logo', logoFile);

      const response = await fetch('/api/admin/branding', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Failed to upload logo');
      }

      const data = await response.json();
      if (data.logo_url) {
        setLogoPreview(data.logo_url);
        setBranding((prev) => (prev ? { ...prev, logo_url: data.logo_url } : prev));
      }

      setLogoFile(null);
    } catch (error) {
      console.error('Failed to upload logo:', error);
      alert(error instanceof Error ? error.message : 'Failed to upload logo');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!branding) return;

    setSaving(true);
    try {
      const response = await fetch('/api/admin/branding', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(branding),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Failed to save branding');
      }

      alert('Branding saved successfully');
    } catch (error) {
      console.error('Failed to save branding:', error);
      alert(error instanceof Error ? error.message : 'Failed to save branding');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Dashboard Branding</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Customize the dashboard appearance.</p>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden">
          <div className="p-4 border-b border-outline-variant">
            <p className="font-body-sm text-body-sm text-on-surface-variant">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div>
        <h2 className="font-headline-sm text-headline-sm font-bold text-primary">Dashboard Branding</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Customize the dashboard appearance.</p>
      </div>

      <div className="bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden">
        <div className="p-4 border-b border-outline-variant">
          <h3 className="font-label-caps text-label-caps text-primary">Header Logo</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Upload a logo for the dashboard header. Use an SVG with transparent background for best results.
          </p>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-32 h-16 border border-outline-variant rounded bg-surface-container flex items-center justify-center overflow-hidden">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo preview" className="max-w-full max-h-full object-contain" />
              ) : (
                <span className="font-body-xs text-body-xs text-on-surface-variant">No logo</span>
              )}
            </div>

            <div className="flex-1">
              <input
                type="file"
                id="logo-upload"
                accept="image/svg+xml,image/png,image/jpeg,image/webp"
                onChange={handleLogoChange}
                className="hidden"
              />
              <div className="flex gap-2">
                <label
                  htmlFor="logo-upload"
                  className="px-4 py-2 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
                >
                  Browse
                </label>
                <button
                  type="button"
                  onClick={handleLogoUpload}
                  disabled={!logoFile || uploading}
                  className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Upload Logo'}
                </button>
              </div>
              {logoFile && (
                <p className="font-body-xs text-body-xs text-on-surface-variant mt-1">
                  Selected: {logoFile.name}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden">
        <div className="p-4 border-b border-outline-variant">
          <h3 className="font-label-caps text-label-caps text-primary">General Settings</h3>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label htmlFor="dashboard_title" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
              Dashboard Title
            </label>
            <input
              id="dashboard_title"
              type="text"
              value={branding?.dashboard_title || ''}
              onChange={(e) => setBranding((prev) => (prev ? { ...prev, dashboard_title: e.target.value } : prev))}
              className="w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <div>
            <label htmlFor="sidebar_title" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
              Sidebar Title
            </label>
            <input
              id="sidebar_title"
              type="text"
              value={branding?.sidebar_title || ''}
              onChange={(e) => setBranding((prev) => (prev ? { ...prev, sidebar_title: e.target.value } : prev))}
              className="w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <div>
            <label htmlFor="sidebar_subtitle" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
              Sidebar Subtitle
            </label>
            <input
              id="sidebar_subtitle"
              type="text"
              value={branding?.sidebar_subtitle || ''}
              onChange={(e) => setBranding((prev) => (prev ? { ...prev, sidebar_subtitle: e.target.value } : prev))}
              className="w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
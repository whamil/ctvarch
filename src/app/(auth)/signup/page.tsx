'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AUTHENTICATION_DISABLED_MESSAGE, AUTHENTICATION_ENABLED } from '@/lib/auth-status';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('VIEWER');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('ctv-theme') : null;
    if (stored === 'dark') {
      document.documentElement.classList.add('dark');
    }
  }, []);

  if (!AUTHENTICATION_ENABLED) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md text-center">
          <h1 className="font-display-lg text-display-lg text-primary mb-2">Create Account</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{AUTHENTICATION_DISABLED_MESSAGE}</p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create account');
      } else {
        router.push('/login');
        router.refresh();
      }
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-8">
          <h1 className="font-display-lg text-display-lg text-primary mb-2">Create Account</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-6">
            Sign up for a new account.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded border border-error bg-error-container">
              <p className="font-body-sm text-body-sm text-on-error-container">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                FULL NAME
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 border border-outline-variant rounded-DEFAULT bg-surface-container-lowest text-body-sm font-body-sm focus:outline-none focus:border-primary"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label htmlFor="email" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                EMAIL
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2 border border-outline-variant rounded-DEFAULT bg-surface-container-lowest text-body-sm font-body-sm focus:outline-none focus:border-primary"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                PASSWORD
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full px-4 py-2 border border-outline-variant rounded-DEFAULT bg-surface-container-lowest text-body-sm font-body-sm focus:outline-none focus:border-primary"
                placeholder="••••••••"
              />
              <p className="mt-1 font-body-xs text-body-xs text-on-surface-variant">
                Must be at least 8 characters with uppercase, lowercase, number, and special character.
              </p>
            </div>
            <div>
              <label htmlFor="role" className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                ROLE
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-4 py-2 border border-outline-variant rounded-DEFAULT bg-surface-container-lowest text-body-sm font-body-sm focus:outline-none focus:border-primary"
              >
                <option value="VIEWER">Viewer</option>
                <option value="EDITOR">Editor</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-on-primary font-label-caps text-label-caps px-4 py-3 rounded-DEFAULT hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Already have an account?{' '}
              <Link href="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

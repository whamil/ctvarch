'use client';

import { useState, useEffect, useCallback } from 'react';

interface UserRow {
  id: string;
  name: string | null;
  email: string;
  role: 'ADMIN' | 'EDITOR' | 'VIEWER';
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface UserForm {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'EDITOR' | 'VIEWER';
}

const EMPTY_FORM: UserForm = { name: '', email: '', password: '', role: 'VIEWER' };

const inputClass =
  'w-full bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 20, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UserForm>(EMPTY_FORM);
  const [success, setSuccess] = useState<string | null>(null);

  const loadUsers = useCallback(async (page: number, query: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (query) params.set('search', query);
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to load users');
      }
      const data = await res.json();
      setUsers(data.users);
      setPagination(data.pagination);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(1, '');
  }, [loadUsers]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const openEdit = (user: UserRow) => {
    setEditingId(user.id);
    setForm({ name: user.name || '', email: user.email, password: '', role: user.role });
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const isEdit = editingId !== null;
      const payload = isEdit
        ? { name: form.name, email: form.email, role: form.role, ...(form.password ? { password: form.password } : {}) }
        : form;

      const res = await fetch(isEdit ? `/api/admin/users/${editingId}` : '/api/admin/users', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save user');
      }

      const result = await res.json().catch(() => ({}));
      const savedUser = result.user as UserRow | undefined;
      const label = savedUser?.name || savedUser?.email || 'the user';

      closeForm();
      await loadUsers(isEdit ? pagination.page : 1, search);
      setSuccess(
        isEdit
          ? `Changes to ${label} saved to the database.`
          : `User ${label} created and saved to the database.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user: UserRow) => {
    if (!window.confirm(`Delete user ${user.email}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete user');
      }
      await loadUsers(pagination.page, search);
      setSuccess(`User ${user.name || user.email} deleted from the database.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers(1, search);
  };

  const changePage = (page: number) => {
    if (page < 1 || page > pagination.totalPages) return;
    loadUsers(page, search);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-primary">User Management</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Create, update, and remove system user accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity"
        >
          Add User
        </button>
      </div>

      {error && !showForm && (
        <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4">
          <p className="font-body-sm text-body-sm text-primary">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 flex justify-between items-center gap-4">
          <p className="font-body-sm text-body-sm text-primary">{success}</p>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden">
        <div className="p-4 border-b border-outline-variant">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className={inputClass}
            />
            <button
              type="submit"
              className="px-4 py-2 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="p-4 border-b border-outline-variant space-y-4 bg-surface-container-lowest">
            <h3 className="font-label-caps text-label-caps text-primary">
              {editingId ? 'Edit User' : 'New User'}
            </h3>

            {error && <p className="font-body-sm text-body-sm text-primary">{error}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">
                  Password{editingId ? ' (leave blank to keep)' : ''}
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  className={inputClass}
                  required={!editingId}
                  autoComplete="new-password"
                />
                <p className="font-body-xs text-body-xs text-on-surface-variant mt-1">
                  At least 8 characters, including an uppercase letter, a lowercase letter, a number, and a special
                  character (e.g. <span className="font-body-xs text-body-xs text-primary">Passw0rd!</span>).
                </p>
              </div>
              <div>
                <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as UserForm['role'] }))}
                  className={inputClass}
                >
                  <option value="VIEWER">Viewer</option>
                  <option value="EDITOR">Editor</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="px-4 py-2 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-primary text-on-primary rounded-DEFAULT font-body-sm text-body-sm hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Update User' : 'Create User'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-outline-variant">
                <th className="p-3 font-label-caps text-label-caps text-on-surface-variant">Name</th>
                <th className="p-3 font-label-caps text-label-caps text-on-surface-variant">Email</th>
                <th className="p-3 font-label-caps text-label-caps text-on-surface-variant">Role</th>
                <th className="p-3 font-label-caps text-label-caps text-on-surface-variant">Created</th>
                <th className="p-3 font-label-caps text-label-caps text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-4 font-body-sm text-body-sm text-on-surface-variant">
                    Loading...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 font-body-sm text-body-sm text-on-surface-variant">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="border-b border-outline-variant last:border-b-0">
                    <td className="p-3 font-body-sm text-body-sm text-primary">{user.name || '—'}</td>
                    <td className="p-3 font-body-sm text-body-sm text-on-surface-variant">{user.email}</td>
                    <td className="p-3 font-body-sm text-body-sm text-on-surface-variant">{user.role}</td>
                    <td className="p-3 font-body-sm text-body-sm text-on-surface-variant">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(user)}
                          className="px-3 py-1 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(user)}
                          className="px-3 py-1 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-primary hover:bg-surface-container transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-outline-variant flex justify-between items-center">
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => changePage(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="px-3 py-1 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => changePage(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="px-3 py-1 border border-outline-variant rounded-DEFAULT font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
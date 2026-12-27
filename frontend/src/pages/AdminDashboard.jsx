import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  Lock,
  LogOut,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { formatDateOnly, formatDateTime } from '../utils/storage';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// RBAC Admin portal: lists users, views file names only (no content), and exports CSV report
export default function AdminDashboard() {
  const { user, theme, toggleTheme, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAdmins: 0,
    totalNotes: 0,
    totalTodos: 0,
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [downloading, setDownloading] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);
  const [userFiles, setUserFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState('');
  const [roleUpdatingId, setRoleUpdatingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/admin/overview');
        if (!active) return;
        setStats(data.stats || {});
        setUsers(data.users || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load admin overview.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleViewFiles = async (targetUser) => {
    setSelectedUser(targetUser);
    setUserFiles([]);
    setFilesError('');
    setFilesLoading(true);
    try {
      const data = await apiRequest(`/admin/users/${targetUser.id}/notes`);
      setUserFiles(data.files || []);
    } catch (err) {
      setFilesError(err.message || 'Could not load user file names.');
    } finally {
      setFilesLoading(false);
    }
  };

  const handleToggleRole = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    setRoleUpdatingId(targetUser.id);
    setError('');
    try {
      const data = await apiRequest(`/admin/users/${targetUser.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      const updatedRole = data.user?.role || nextRole;
      setUsers((prev) => {
        const nextUsers = prev.map((u) =>
          u.id === targetUser.id ? { ...u, role: updatedRole } : u
        );
        setStats((s) => ({
          ...s,
          totalUsers: nextUsers.filter((u) => u.role !== 'admin').length,
          totalAdmins: nextUsers.filter((u) => u.role === 'admin').length,
        }));
        return nextUsers;
      });
    } catch (err) {
      setError(err.message || 'Could not update user role.');
    } finally {
      setRoleUpdatingId(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeletingUser(true);
    setError('');
    try {
      await apiRequest(`/admin/users/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setUsers((prev) => {
        const nextUsers = prev.filter((u) => u.id !== deleteTarget.id);
        setStats({
          totalUsers: nextUsers.filter((u) => u.role !== 'admin').length,
          totalAdmins: nextUsers.filter((u) => u.role === 'admin').length,
          totalNotes: nextUsers.reduce((sum, u) => sum + (u.notes_count || 0), 0),
          totalTodos: nextUsers.reduce((sum, u) => sum + (u.todos_count || 0), 0),
        });
        return nextUsers;
      });
      if (selectedUser?.id === deleteTarget.id) {
        setSelectedUser(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || 'Could not delete user.');
    } finally {
      setDeletingUser(false);
    }
  };

  const handleDownloadCsv = async () => {
    setDownloading(true);
    setError('');
    try {
      const token =
        localStorage.getItem('notespace_token') ||
        sessionStorage.getItem('notespace_token');
      const res = await fetch(`${API_BASE_URL}/admin/report.csv`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error('Failed to download CSV report.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `notespace-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Could not export CSV report.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-brand">
          <span className="brand-icon-badge" aria-hidden="true">
            <ShieldCheck size={18} />
          </span>
          <div>
            <strong>NoteSpace Admin</strong>
            <span className="admin-brand-sub"></span>
          </div>
        </div>

        <div className="admin-topbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/dashboard')}
          >
            <BookOpen size={16} />
            <span>My Notes</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadCsv}
            disabled={downloading}
          >
            <Download size={16} />
            <span>{downloading ? 'Exporting...' : 'Download CSV Report'}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-welcome-row">
          <div>
            <h1>Users &amp; Files Overview</h1>
            
          </div>
        </div>

        {error && <div className="form-alert form-alert--error">{error}</div>}

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <span className="admin-stat-label">Registered Users</span>
            <strong className="admin-stat-value">{stats.totalUsers ?? 0}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Total Note Files</span>
            <strong className="admin-stat-value">{stats.totalNotes ?? 0}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Active Reminders</span>
            <strong className="admin-stat-value">{stats.totalTodos ?? 0}</strong>
          </div>
        </div>

        <section className="admin-table-card">
          <div className="admin-table-toolbar">
            <div className="admin-table-title">
              <Users size={18} />
              <h2>All Accounts ({filteredUsers.length})</h2>
            </div>
            <div className="admin-search-box">
              <Search size={15} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, or role..."
              />
            </div>
          </div>

          {loading ? (
            <div className="admin-empty">Loading accounts...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="admin-empty">No matching users found.</div>
          ) : (
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Auth</th>
                    <th>Files (Notes)</th>
                    <th>Todos</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="admin-user-cell">
                          <strong>{u.name}</strong>
                          <span>{u.email}</span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`admin-badge ${
                            u.role === 'admin' ? 'admin-badge--admin' : 'admin-badge--user'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span className="admin-muted">{u.auth_provider}</span>
                      </td>
                      <td>
                        <strong>{u.notes_count}</strong>
                        {u.deleted_notes_count > 0 && (
                          <span className="admin-muted"> (+{u.deleted_notes_count} bin)</span>
                        )}
                      </td>
                      <td>{u.todos_count}</td>
                      <td>{formatDateOnly(u.created_at)}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleViewFiles(u)}
                          >
                            <Eye size={14} />
                            <span>View Files</span>
                          </button>
                          {u.id !== user?.id && (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={roleUpdatingId === u.id}
                                onClick={() => handleToggleRole(u)}
                              >
                                <ShieldCheck size={14} />
                                <span>
                                  {roleUpdatingId === u.id
                                    ? 'Updating...'
                                    : u.role === 'admin'
                                    ? 'Make User'
                                    : 'Make Admin'}
                                </span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() => setDeleteTarget(u)}
                              >
                                <Trash2 size={14} />
                                <span>Delete</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {selectedUser && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedUser(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card admin-files-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="modal-icon-badge">
                  <FileText size={20} />
                </span>
                <div>
                  <h3>{selectedUser.name}&apos;s Files</h3>
                  <p className="modal-desc">{selectedUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedUser(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-privacy-note">
              <Lock size={14} />
              <span>
                Privacy enforced: Only file names and metadata are visible. Note contents cannot
                be accessed by admins.
              </span>
            </div>

            {filesError && <div className="form-alert form-alert--error">{filesError}</div>}

            {filesLoading ? (
              <div className="admin-empty">Loading file names...</div>
            ) : userFiles.length === 0 ? (
              <div className="admin-empty">This user has not created any files yet.</div>
            ) : (
              <ul className="admin-file-list">
                {userFiles.map((file) => {
                  const statusLabel = file.is_deleted
                    ? 'Recycle Bin'
                    : file.is_archived
                    ? 'Archived'
                    : 'Active';
                  return (
                    <li key={file.id} className="admin-file-item">
                      <div className="admin-file-main">
                        <FileText size={16} />
                        <div>
                          <strong>{file.title || 'Untitled Note'}</strong>
                          <span className="admin-file-meta">
                            {file.category || 'General'} · Updated {formatDateTime(file.updated_at)}
                          </span>
                        </div>
                      </div>
                      <div className="admin-file-tags">
                        {file.is_locked && <span className="admin-badge admin-badge--locked">Locked</span>}
                        {file.is_pinned && <span className="admin-badge">Pinned</span>}
                        <span className="admin-badge">{statusLabel}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="modal-backdrop"
          onClick={() => !deletingUser && setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="modal-icon-badge danger">
                  <Trash2 size={20} />
                </span>
                <div>
                  <h3>Delete User Account</h3>
                  <p className="modal-desc">
                    Are you sure you want to permanently delete <strong>{deleteTarget.name}</strong> ({deleteTarget.email})?
                    All of their notes and reminders will also be removed.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => !deletingUser && setDeleteTarget(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={deletingUser}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deletingUser}
                onClick={handleConfirmDeleteUser}
              >
                {deletingUser ? 'Deleting...' : 'Delete User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

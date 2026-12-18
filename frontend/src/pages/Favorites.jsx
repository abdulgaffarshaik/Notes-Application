import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List, Plus, SearchX, Star } from 'lucide-react';
import NoteCard from '../components/NoteCard';
import PasswordModal from '../components/PasswordModal';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';

export default function Favorites() {
  const {
    notes = [],
    loading = false,
    searchQuery = '',
    setSearchQuery,
    filterNotesByQuery,
    archiveNote,
    restoreNote,
    lockNote,
    softDeleteNote,
    updateNote,
    toggleFavorite,
  } = useNotes();
  const { verifyAccountPassword } = useAuth();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('grid');
  const [lockTarget, setLockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const favoriteNotes = useMemo(() => {
    const filtered = notes.filter((note) => {
      const isFav = note.is_favorite === true || note.isFavorite === true;
      const isDeleted = note.status === 'deleted' || note.is_deleted === true;
      return isFav && !isDeleted;
    });

    return [...filtered].sort((a, b) => {
      const aPinned = Boolean(a.isPinned || a.is_pinned);
      const bPinned = Boolean(b.isPinned || b.is_pinned);
      if (aPinned !== bPinned) return bPinned ? 1 : -1;
      const aTime = new Date(a.updatedAt || a.updated_at || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.updated_at || b.createdAt || 0).getTime();
      return bTime - aTime;
    });
  }, [notes]);

  const visibleNotes =
    typeof filterNotesByQuery === 'function'
      ? filterNotesByQuery(favoriteNotes)
      : favoriteNotes;

  const isSearching = Boolean(searchQuery.trim());

  const handleOpenOrEdit = (note) => {
    navigate(`/dashboard/note/${note.id}`);
  };

  const handleToggleFavorite = (note) => {
    if (typeof toggleFavorite === 'function') {
      toggleFavorite(note.id);
      return;
    }
    if (typeof updateNote === 'function') {
      const currentFav = note.is_favorite === true || note.isFavorite === true;
      updateNote(note.id, {
        is_favorite: !currentFav,
        isFavorite: !currentFav,
      });
    }
  };

  const handleLockConfirm = async (password) => {
    if (!lockTarget) return false;
    await lockNote(lockTarget.id, password);
    return true;
  };

  const handleDeleteConfirm = async (password) => {
    const valid = await verifyAccountPassword(password);
    if (!valid) return false;
    if (deleteTarget) {
      await softDeleteNote(deleteTarget.id);
    }
    return true;
  };

  if (loading) {
    return (
      <div className="page-loader">
        <div className="loader-spinner" />
        <span>Loading favorite notes...</span>
      </div>
    );
  }

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isSearching ? `Favorites matching "${searchQuery.trim()}"` : 'Favorites'}
          </h1>
          <p className="page-subtitle">
            {visibleNotes.length}{' '}
            {visibleNotes.length === 1 ? 'favorite note' : 'favorite notes'}
            {isSearching ? ' matched your search' : ''}
          </p>
        </div>

        <div className="page-actions">
          <div className="view-toggle" role="group" aria-label="View layout">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid View"
              aria-label="Grid View"
            >
              <LayoutGrid size={17} />
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List View"
              aria-label="List View"
            >
              <List size={17} />
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{
              backgroundColor: '#15803d',
              borderColor: '#15803d',
              color: '#ffffff',
            }}
            onClick={() => navigate('/dashboard/new')}
          >
            <Plus size={18} />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {visibleNotes.length === 0 ? (
        <div className="empty-state">
          <div
            className="empty-state-icon"
            style={{
              backgroundColor: 'var(--success-bg, #DCFCE7)',
              color: 'var(--success, #15803D)',
            }}
          >
            {isSearching ? <SearchX size={34} /> : <Star size={34} />}
          </div>
          <h3>{isSearching ? 'No favorite notes found' : 'No favorite notes yet'}</h3>
          <p>
            {isSearching
              ? 'Try searching with a different keyword, title, or phrase.'
              : 'Star your most important notes from All Notes or the editor to access them quickly here.'}
          </p>
          {isSearching ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSearchQuery && setSearchQuery('')}
            >
              Clear Search
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              style={{
                backgroundColor: '#15803d',
                borderColor: '#15803d',
                color: '#ffffff',
              }}
              onClick={() => navigate('/dashboard')}
            >
              Browse All Notes
            </button>
          )}
        </div>
      ) : (
        <div className={viewMode === 'grid' ? 'notes-grid' : 'notes-list'}>
          {visibleNotes.map((note) => {
            const cardVariant = note.isLocked
              ? 'locked'
              : note.status === 'archived'
                ? 'archived'
                : 'active';

            return (
              <NoteCard
                key={note.id}
                note={note}
                viewMode={viewMode}
                variant={cardVariant}
                onOpen={handleOpenOrEdit}
                onEdit={handleOpenOrEdit}
                onArchive={(n) => archiveNote && archiveNote(n.id)}
                onRestore={(n) => restoreNote && restoreNote(n.id)}
                onLock={(n) => setLockTarget(n)}
                onDelete={(n) => setDeleteTarget(n)}
                onToggleFavorite={handleToggleFavorite}
              />
            );
          })}
        </div>
      )}

      <button
        type="button"
        className="fab-new-note"
        style={{
          background: 'linear-gradient(135deg, #15803d, #16a34a)',
        }}
        onClick={() => navigate('/dashboard/new')}
        title="Create New Note"
        aria-label="Create New Note"
      >
        <Plus size={24} />
      </button>

      <PasswordModal
        isOpen={Boolean(lockTarget)}
        mode="create"
        title={`Lock "${lockTarget?.title || 'Note'}"`}
        description="Create a password to move this note into Locked Notes."
        confirmLabel="Lock Note"
        helperText="Demo note: browser-only password hashing is for demonstration and is not production-grade security."
        onConfirm={handleLockConfirm}
        onClose={() => setLockTarget(null)}
      />

      <PasswordModal
        isOpen={Boolean(deleteTarget)}
        mode="confirm-delete"
        title="Move Note to Recycle Bin"
        description={`Enter your account password to move "${deleteTarget?.title || 'this note'}" to Recycle Bin.`}
        confirmLabel="Move to Bin"
        danger
        helperText="Tip: Use your login password."
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </section>
  );
}

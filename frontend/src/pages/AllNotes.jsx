import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List, Plus, SearchX, StickyNote } from 'lucide-react';
import NoteCard from '../components/NoteCard';
import PasswordModal from '../components/PasswordModal';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';
const CATEGORIES = ['All', 'General', 'Work', 'Personal', 'Ideas', 'Study', 'Tasks'];

export default function AllNotes() {
  // Displays active notes with search, category filters, and grid/list view
  const {
    activeNotes,
    searchQuery,
    setSearchQuery,
    filterNotesByQuery,
    togglePinNote,
    toggleFavoriteNote,
    archiveNote,
    lockNote,
    softDeleteNote,
  } = useNotes();
  const { verifyAccountPassword } = useAuth();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('grid');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lockTarget, setLockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const searchedNotes = filterNotesByQuery(activeNotes);
  const visibleNotes =
    selectedCategory === 'All'
      ? searchedNotes
      : searchedNotes.filter((n) => (n.category || 'General') === selectedCategory);
  const handleOpenOrEdit = (note) => { // Navigates to note editor page
    navigate(`/dashboard/note/${note.id}`);
  };
  const handleLockConfirm = async (password) => { // Locks selected note with password
    if (!lockTarget) return false;
    await lockNote(lockTarget.id, password);
    return true;
  };
  const handleDeleteConfirm = async (password) => { // Verifies password if needed and moves note to bin
    const valid = await verifyAccountPassword(password);
    if (!valid) return false;
    if (deleteTarget) {
      softDeleteNote(deleteTarget.id);
    }
    return true;
  };
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {searchQuery.trim() ? `Search Results for "${searchQuery.trim()}"` : 'All Notes'}
          </h1>
          <p className="page-subtitle">
            {visibleNotes.length} {visibleNotes.length === 1 ? 'note' : 'notes'}
            {searchQuery.trim() ? ' matched your search' : ' in your active workspace'}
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
            onClick={() => navigate('/dashboard/new')}
          >
            <Plus size={18} />
            <span>New Note</span>
          </button>
        </div>
      </div>
      <div className="category-filter-bar" role="group" aria-label="Filter by category">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`category-filter-pill ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>
      {visibleNotes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            {searchQuery.trim() ? <SearchX size={34} /> : <StickyNote size={34} />}
          </div>
          <h3>{searchQuery.trim() ? 'No Notes Found' : 'No active notes yet'}</h3>
          <p>
            {searchQuery.trim()
              ? 'Try searching with a different keyword, title, or symbol.'
              : 'Create your first rich-text note with formatting, images, and custom colors.'}
          </p>
          {searchQuery.trim() ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSearchQuery('')}
            >
              Clear Search
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/dashboard/new')}
            >
              <Plus size={18} />
              <span>Create First Note</span>
            </button>
          )}
        </div>
      ) : (
        <div className={viewMode === 'grid' ? 'notes-grid' : 'notes-list'}>
          {visibleNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              viewMode={viewMode}
              variant="active"
              onOpen={handleOpenOrEdit}
              onEdit={handleOpenOrEdit}
              onTogglePin={(n) => togglePinNote(n.id)}
              onToggleFavorite={(n) => toggleFavoriteNote(n.id)}
              onArchive={(n) => archiveNote(n.id)}
              onLock={(n) => setLockTarget(n)}
              onDelete={(n) => setDeleteTarget(n)}
            />
          ))}
        </div>
      )}
      {/* Floating (+) Action Button */}
      <button
        type="button"
        className="fab-new-note"
        onClick={() => navigate('/dashboard/new')}
        title="Create New Note"
        aria-label="Create New Note"
      >
        <Plus size={24} />
      </button>
      {/* Lock Note Modal */}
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
      {/* Delete Note Password Confirmation Modal */}
      <PasswordModal
        isOpen={Boolean(deleteTarget)}
        mode="confirm-delete"
        title="Move Note to Recycle Bin"
        description={`Enter your account password to move "${deleteTarget?.title || 'this note'}" to Recycle Bin.`}
        confirmLabel="Move to Bin"
        danger
        helperText="Tip: Use your login password (Demo account: Demo@1234)."
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </section>
  );
}

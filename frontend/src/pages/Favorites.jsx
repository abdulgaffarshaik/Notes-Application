import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Star } from 'lucide-react';
import NoteCard from '../components/NoteCard';
import PasswordModal from '../components/PasswordModal';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';

export default function Favorites() { // Lists all notes marked as favorite
  const {
    favoriteNotes,
    filterNotesByQuery,
    togglePinNote,
    toggleFavoriteNote,
    archiveNote,
    lockNote,
    softDeleteNote,
  } = useNotes();
  const { verifyAccountPassword } = useAuth();
  const navigate = useNavigate();
  const [lockTarget, setLockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const visibleNotes = filterNotesByQuery(favoriteNotes);

  const handleOpenOrEdit = (note) => { // Opens selected favorite note in editor
    navigate(`/dashboard/note/${note.id}`);
  };

  const handleLockConfirm = async (password) => { // Locks selected favorite note with password
    if (!lockTarget) return false;
    await lockNote(lockTarget.id, password);
    return true;
  };

  const handleDeleteConfirm = async (password) => { // Verifies password if needed and moves favorite note to bin
    const valid = await verifyAccountPassword(password);
    if (!valid) return false;
    if (deleteTarget) {
      await softDeleteNote(deleteTarget.id);
    }
    return true;
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">Favorites</h1>
          <p className="page-subtitle">
            {visibleNotes.length} favorite {visibleNotes.length === 1 ? 'note' : 'notes'}
          </p>
        </div>

        <div className="page-actions">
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

      {visibleNotes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Star size={34} />
          </div>
          <h3>No favorite notes yet</h3>
          <p>Click the star icon on any note to mark it as a favorite for quick access.</p>
        </div>
      ) : (
        <div className="notes-grid">
          {visibleNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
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

      <PasswordModal
        isOpen={Boolean(lockTarget)}
        mode="create"
        title={`Lock "${lockTarget?.title || 'Note'}"`}
        description="Create a password to move this note into Locked Notes."
        confirmLabel="Lock Note"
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
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </section>
  );
}

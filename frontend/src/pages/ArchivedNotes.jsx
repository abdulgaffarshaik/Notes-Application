import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, SearchX } from 'lucide-react';
import NoteCard from '../components/NoteCard';
import PasswordModal from '../components/PasswordModal';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';
export default function ArchivedNotes() { // Displays archived notes with restore and delete actions
  const {
    archivedNotes,
    searchQuery,
    setSearchQuery,
    filterNotesByQuery,
    restoreNote,
    permanentlyDeleteNote,
  } = useNotes();
  const { verifyAccountPassword } = useAuth();
  const navigate = useNavigate();
  const [permDeleteTarget, setPermDeleteTarget] = useState(null);
  const visibleNotes = filterNotesByQuery(archivedNotes);
  const handleConfirmPermanentDelete = async (password) => { // Verifies password if needed and permanently deletes archived note
    const valid = await verifyAccountPassword(password);
    if (!valid) return false;
    if (permDeleteTarget) {
      permanentlyDeleteNote(permDeleteTarget.id);
    }
    return true;
  };
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">Archived Notes</h1>
          <p className="page-subtitle">
            {visibleNotes.length} archived {visibleNotes.length === 1 ? 'note' : 'notes'}
          </p>
        </div>
      </div>
      {visibleNotes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            {searchQuery.trim() ? <SearchX size={34} /> : <Archive size={34} />}
          </div>
          <h3>{searchQuery.trim() ? 'No Notes Found' : 'No archived notes'}</h3>
          <p>
            {searchQuery.trim()
              ? 'No archived notes matched your search query.'
              : 'Archive notes from All Notes to keep your workspace clutter-free.'}
          </p>
          {searchQuery.trim() && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSearchQuery('')}
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="notes-grid">
          {visibleNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              variant="archived"
              onOpen={(n) => navigate(`/dashboard/note/${n.id}`)}
              onRestore={(n) => restoreNote(n.id)}
              onPermanentDelete={(n) => setPermDeleteTarget(n)}
            />
          ))}
        </div>
      )}
      <PasswordModal
        isOpen={Boolean(permDeleteTarget)}
        mode="confirm-delete"
        title="Permanently Delete Archived Note"
        description={`This action cannot be undone. Enter your account password to permanently delete "${
          permDeleteTarget?.title || 'this note'
        }".`}
        confirmLabel="Delete Forever"
        danger
        helperText="Tip: Use your login password (Demo account: Demo@1234)."
        onConfirm={handleConfirmPermanentDelete}
        onClose={() => setPermDeleteTarget(null)}
      />
    </section>
  );
}

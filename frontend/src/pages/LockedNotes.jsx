import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, SearchX } from 'lucide-react';
import NoteCard from '../components/NoteCard';
import PasswordModal from '../components/PasswordModal';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';
export default function LockedNotes() { // Password-protected vault for locked notes
  const {
    lockedNotes,
    searchQuery,
    setSearchQuery,
    filterNotesByQuery,
    verifyNotePassword,
    unlockNote,
    softDeleteNote,
  } = useNotes();
  const { verifyAccountPassword } = useAuth();
  const navigate = useNavigate();
  const [modalAction, setModalAction] = useState(null); // { type: 'open' | 'unlock' | 'delete', note }
  const visibleNotes = filterNotesByQuery(lockedNotes);
  const handleConfirm = async (password) => { // Verifies note password to open or unlock a locked note
    if (!modalAction?.note) return false;
    const target = modalAction.note;
    if (modalAction.type === 'open') {
      const valid = await verifyNotePassword(target.id, password);
      if (!valid) return false;
      navigate(`/dashboard/note/${target.id}`, { state: { unlockedVerified: true } });
      return true;
    }
    if (modalAction.type === 'unlock') {
      const unlocked = await unlockNote(target.id, password);
      return unlocked;
    }
    if (modalAction.type === 'delete') {
      const valid = await verifyAccountPassword(password);
      if (!valid) return false;
      softDeleteNote(target.id);
      return true;
    }
    return false;
  };
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">Locked Notes</h1>
          <p className="page-subtitle">
            {visibleNotes.length} protected {visibleNotes.length === 1 ? 'note' : 'notes'}
          </p>
        </div>
      </div>
      <div className="info-banner">
        <Lock size={16} />
        <span>
          Locked notes hide their content until you verify their password. For this frontend demo,
          passwords are hashed in the browser via SHA-256 (not production-grade server security).
        </span>
      </div>
      {visibleNotes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            {searchQuery.trim() ? <SearchX size={34} /> : <Lock size={34} />}
          </div>
          <h3>{searchQuery.trim() ? 'No Notes Found' : 'No locked notes'}</h3>
          <p>
            {searchQuery.trim()
              ? 'No locked notes matched your search.'
              : 'Use "Lock Note" from any note card or editor menu to password-protect private notes.'}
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
              variant="locked"
              onOpen={(n) => setModalAction({ type: 'open', note: n })}
              onUnlock={(n) => setModalAction({ type: 'unlock', note: n })}
              onDelete={(n) => setModalAction({ type: 'delete', note: n })}
            />
          ))}
        </div>
      )}
      <PasswordModal
        isOpen={Boolean(modalAction)}
        mode={modalAction?.type === 'delete' ? 'confirm-delete' : 'verify'}
        title={
          modalAction?.type === 'unlock'
            ? `Unlock "${modalAction?.note?.title || 'Private Note'}"`
            : modalAction?.type === 'delete'
            ? 'Move Locked Note to Recycle Bin'
            : `Open "${modalAction?.note?.title || 'Private Note'}"`
        }
        description={
          modalAction?.type === 'unlock'
            ? 'Enter the note password to remove protection and move it back to All Notes.'
            : modalAction?.type === 'delete'
            ? 'Enter your account password to move this note to Recycle Bin.'
            : 'Enter the note password to view and edit its private contents.'
        }
        confirmLabel={
          modalAction?.type === 'unlock'
            ? 'Unlock Note'
            : modalAction?.type === 'delete'
            ? 'Move to Bin'
            : 'Verify & Open'
        }
        danger={modalAction?.type === 'delete'}
        helperText={
          modalAction?.type === 'delete'
            ? 'Tip: Use your login password (Demo account: Demo@1234).'
            : undefined
        }
        onConfirm={handleConfirm}
        onClose={() => setModalAction(null)}
      />
    </section>
  );
}

import React, { useMemo, useState } from 'react';
import { Bell, RotateCcw, SearchX, Trash2 } from 'lucide-react';
import NoteCard from '../components/NoteCard';
import PasswordModal from '../components/PasswordModal';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';
import { formatDateOnly, formatDateTime } from '../utils/storage';
export default function RecycleBin() { 
  // Shows deleted notes and reminders with restore or permanent erase// Shows deleted notes and reminders with restore or permanent erase
  const {
    deletedNotes,
    deletedTodos,
    searchQuery,
    setSearchQuery,
    filterNotesByQuery,
    restoreNote,
    permanentlyDeleteNote,
    restoreReminder,
    permanentlyDeleteReminder,
    emptyRecycleBin,
  } = useNotes();
  const { verifyAccountPassword } = useAuth();
  const [permDeleteTarget, setPermDeleteTarget] = useState(null);
  const [emptyBinOpen, setEmptyBinOpen] = useState(false);
  const visibleNotes = filterNotesByQuery(deletedNotes);
  const visibleTodos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deletedTodos;
    return deletedTodos.filter((t) => (t.title || '').toLowerCase().includes(q));
  }, [deletedTodos, searchQuery]);
  const totalDeletedCount = deletedNotes.length + deletedTodos.length;
  const totalVisibleCount = visibleNotes.length + visibleTodos.length; 
  const handleConfirmSingleDelete = async (password) => {// Permanently deletes a single trashed note or reminder
    const valid = await verifyAccountPassword(password);
    if (!valid) return false;
    if (permDeleteTarget) {
      if (permDeleteTarget.type === 'todo') {
        await permanentlyDeleteReminder(permDeleteTarget.item.id);
      } else {
        await permanentlyDeleteNote(permDeleteTarget.item.id);
      }
    }
    return true;
  };
  const handleConfirmEmptyBin = async (password) => { // Permanently clears all items in the recycle bin
    const valid = await verifyAccountPassword(password);
    if (!valid) return false;
    await emptyRecycleBin();
    return true;
  };
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">Recycle Bin</h1>
          <p className="page-subtitle">
            {deletedNotes.length} {deletedNotes.length === 1 ? 'note' : 'notes'},{' '}
            {deletedTodos.length} {deletedTodos.length === 1 ? 'reminder' : 'reminders'} in trash
          </p>
        </div>
        {totalDeletedCount > 0 && (
          <div className="page-actions">
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setEmptyBinOpen(true)}
            >
              <Trash2 size={16} />
              <span>Empty Recycle Bin</span>
            </button>
          </div>
        )}
      </div>
      {totalVisibleCount === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            {searchQuery.trim() ? <SearchX size={34} /> : <Trash2 size={34} />}
          </div>
          <h3>{searchQuery.trim() ? 'No Items Found' : 'Recycle Bin is empty'}</h3>
          <p>
            {searchQuery.trim()
              ? 'No deleted notes or reminders matched your search.'
              : 'Deleted notes and reminders appear here so you can restore or permanently erase them.'}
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
        <>
          {visibleNotes.length > 0 && (
            <div className="notes-grid">
              {visibleNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  variant="deleted"
                  onOpen={() => {}}
                  onRestore={(n) => restoreNote(n.id)}
                  onPermanentDelete={(n) => setPermDeleteTarget({ type: 'note', item: n })}
                />
              ))}
            </div>
          )}
          {visibleTodos.length > 0 && (
            <div style={{ marginTop: visibleNotes.length > 0 ? '2rem' : 0 }}>
              <h2 className="section-title" style={{ marginBottom: '1rem', fontSize: '1.1rem', fontWeight: 600 }}>
                Deleted Reminders ({visibleTodos.length})
              </h2>
              <div className="notes-grid">
                {visibleTodos.map((todo) => (
                  <div key={todo.id} className="note-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                        <Bell size={16} />
                        <h3 className="note-card-title" style={{ margin: 0 }}>{todo.title}</h3>
                      </div>
                      {(todo.date || todo.time) && (
                        <p className="note-card-preview" style={{ margin: '0.25rem 0' }}>
                          Scheduled: {todo.date ? formatDateOnly(todo.date) : ''} {todo.time || ''}
                        </p>
                      )}
                      {todo.deletedAt && (
                        <p className="note-card-meta" style={{ fontSize: '0.8rem', opacity: 0.75 }}>
                          Deleted {formatDateTime(todo.deletedAt)}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => restoreReminder(todo.id)}
                      >
                        <RotateCcw size={14} />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setPermDeleteTarget({ type: 'todo', item: todo })}
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <PasswordModal
        isOpen={Boolean(permDeleteTarget)}
        mode="confirm-delete"
        title={permDeleteTarget?.type === 'todo' ? 'Permanently Delete Reminder' : 'Permanently Delete Note'}
        description={`Are you sure? Enter your account password to permanently erase "${
          permDeleteTarget?.item?.title || 'this item'
        }".`}
        confirmLabel="Delete Permanently"
        danger
        helperText="Tip: Use your login password."
        onConfirm={handleConfirmSingleDelete}
        onClose={() => setPermDeleteTarget(null)}
      />
      <PasswordModal
        isOpen={emptyBinOpen}
        mode="confirm-delete"
        title="Empty Recycle Bin"
        description={`Enter your account password to permanently delete all ${totalDeletedCount} items in the Recycle Bin.`}
        confirmLabel="Empty Bin"
        danger
        helperText="Tip: Use your login password."
        onConfirm={handleConfirmEmptyBin}
        onClose={() => setEmptyBinOpen(false)}
      />
    </section>
  );
}
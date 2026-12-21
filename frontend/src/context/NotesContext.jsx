import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { hashPassword, stripHtml, verifyPasswordHash } from '../utils/storage';
import { apiRequest } from '../utils/api';
const NotesContext = createContext(null);
// Maps backend snake_case note object to frontend camelCase shape
function mapBackendNote(n) {
  let status = 'active';
  if (n.is_deleted) status = 'deleted';
  else if (n.is_archived) status = 'archived';
  return {
    id: String(n.id),
    title: n.title || 'Untitled Note',
    content: n.content || '',
    color: n.color || '#FFFFFF',
    status,
    isPinned: Boolean(n.is_pinned),
    isFavorite: Boolean(n.is_favorite),
    category: n.category || 'General',
    isLocked: Boolean(n.is_locked),
    lockPasswordHash: n.lock_password_hash || null,
    createdAt: n.created_at,
    updatedAt: n.updated_at || n.created_at,
    archivedAt: n.is_archived ? n.updated_at : null,
    deletedAt: n.deleted_at || null,
  };
}
// Maps backend todo row into frontend reminder object
function mapBackendTodoToReminder(t) {
  let date = '';
  let time = '';
  if (t.reminder_at) {
    const dt = new Date(t.reminder_at);
    if (!Number.isNaN(dt.getTime())) {
      const year = dt.getFullYear();
      const month = String(dt.getMonth() + 1).padStart(2, '0');
      const day = String(dt.getDate()).padStart(2, '0');
      date = `${year}-${month}-${day}`;
      time = dt.toTimeString().slice(0, 5);
    }
  }
  return {
    id: String(t.id),
    title: t.task_text,
    date,
    time,
    noteId: t.note_id ? String(t.note_id) : null,
    completed: Boolean(t.is_completed),
    createdAt: t.created_at,
    deletedAt: t.deleted_at || null,
  };
}
export function NotesProvider({ children }) { // handles the notes and reminders CRUD operation and pinging and faviourtes, archive, lock, trash
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [deletedTodos, setDeletedTodos] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const fetchAllData = useCallback(async () => {
    if (!user?.id) {
      setNotes([]);
      setReminders([]);
      setDeletedTodos([]);
      return;
    }
    try {
      const [allRes, archRes, lockRes, trashRes, todosRes] = await Promise.all([
        // By using these routes can fetch data using get method
        apiRequest('/notes?view=all'),
        apiRequest('/notes?view=archived'),
        apiRequest('/notes?view=locked'),
        apiRequest('/trash'),
        apiRequest('/todos'),
      ]);
      const combinedNotes = [
        ...(allRes.notes || []),
        ...(archRes.notes || []),
        ...(lockRes.notes || []),
        ...(trashRes.notes || []),
      ];
      const uniqueMap = new Map();
      combinedNotes.forEach((n) => uniqueMap.set(n.id, mapBackendNote(n)));
      setNotes(Array.from(uniqueMap.values()));
      const todosList = Array.isArray(todosRes) ? todosRes : todosRes.todos || [];
      setReminders(todosList.map(mapBackendTodoToReminder));
      const trashedTodosList = trashRes.todos || [];
      setDeletedTodos(trashedTodosList.map(mapBackendTodoToReminder));
    } catch (err) {
      console.error('Failed to sync with backend:', err);
    }
  }, [user?.id]);
  useEffect(() => {
    if (!user?.id) {
      setNotes([]);
      setReminders([]);
      setDeletedTodos([]);
      setSearchQuery('');
      return;
    }
    fetchAllData();
  }, [user?.id, fetchAllData]);
  const createNote = async ({ // creating notes by using post method
    title = '',
    content = '',
    color = '#FFFFFF',
    category = 'General',
    isPinned = false,
    isFavorite = false,
  } = {}) => {
    const created = await apiRequest('/notes', {
      method: 'POST',
      body: JSON.stringify({
        title: title.trim() || 'Untitled Note',
        content,
        color,
        category: category || 'General',
        is_pinned: isPinned,
        is_favorite: isFavorite,
      }),
    });
    const mapped = mapBackendNote(created);
    setNotes((prev) => [mapped, ...prev]);
    return mapped;
  };
  const updateNote = async (id, updates) => { 
    /* updating the data by usin the payload of created noes data as like pinning note can toggle to unpin the note, 
    toggle the favourites, updating the archive notes, restoring the archive notes*/
    const payload = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.content !== undefined) payload.content = updates.content;
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.isPinned !== undefined) payload.is_pinned = updates.isPinned;
    if (updates.isFavorite !== undefined) payload.is_favorite = updates.isFavorite;
    if (updates.isLocked !== undefined) payload.is_locked = updates.isLocked;
    if (updates.lockPasswordHash !== undefined) payload.lock_password_hash = updates.lockPasswordHash;
    if (updates.status !== undefined) {
      payload.is_archived = updates.status === 'archived';
    }
    const updated = await apiRequest(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const mapped = mapBackendNote(updated);
    setNotes((prev) => prev.map((n) => (n.id === id ? mapped : n)));
  };
  // Toggles pinned status of a note
  const togglePinNote = async (id) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    await updateNote(id, { isPinned: !target.isPinned });
  };
  // Toggles favorite star status of a note
  const toggleFavoriteNote = async (id) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    await updateNote(id, { isFavorite: !target.isFavorite });
  };
  const archiveNote = async (id) => {
    const updated = await apiRequest(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_archived: true }),
    });
    const mapped = mapBackendNote(updated);
    setNotes((prev) => prev.map((n) => (n.id === id ? mapped : n)));
  };
  const restoreNote = async (id) => {
    const target = notes.find((n) => n.id === id);
    if (target?.status === 'deleted') {
      const res = await apiRequest(`/trash/notes/${id}/restore`, { method: 'PUT' });
      const mapped = mapBackendNote(res.item || { ...target, is_deleted: false, is_archived: false });
      setNotes((prev) => prev.map((n) => (n.id === id ? mapped : n)));
    } else {
      const updated = await apiRequest(`/notes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_archived: false }),
      });
      const mapped = mapBackendNote(updated);
      setNotes((prev) => prev.map((n) => (n.id === id ? mapped : n)));
    }
  };

  /*deleting the note, reminder from the dashboard and stores in trash*/
  const softDeleteNote = async (id) => {
    await apiRequest(`/notes/${id}`, { method: 'DELETE' });
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, status: 'deleted', deletedAt: new Date().toISOString() } : n
      )
    );
  };
  //permanently deleting the notes from recycle bin by id
  const permanentlyDeleteNote = async (id) => {
    await apiRequest(`/trash/notes/${id}`, { method: 'DELETE' });
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  // permanently deleting all notes which are tere in the trash
  const emptyRecycleBin = async () => {
    await apiRequest('/trash/empty', { method: 'DELETE' });
    setNotes((prev) => prev.filter((n) => n.status !== 'deleted'));
    setDeletedTodos([]);
  };

  // locking the notes by sha256
  const lockNote = async (id, password) => {
    const passwordHash = await hashPassword(password);
    const updated = await apiRequest(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        is_locked: true,
        lock_password_hash: passwordHash,
      }),
    });
    const mapped = { ...mapBackendNote(updated), lockPasswordHash: passwordHash };
    setNotes((prev) => prev.map((n) => (n.id === id ? mapped : n)));
  };
  //verifies the locked password
  const verifyNotePassword = async (id, password) => {
    const target = notes.find((n) => n.id === id);
    if (!target || !target.lockPasswordHash) return false;
    return verifyPasswordHash(password, target.lockPasswordHash);
  };
  const unlockNote = async (id, password) => {
    const valid = await verifyNotePassword(id, password);
    if (!valid) return false;
    const updated = await apiRequest(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        is_locked: false,
        lock_password_hash: null,
      }),
    });
    const mapped = mapBackendNote(updated);
    setNotes((prev) => prev.map((n) => (n.id === id ? mapped : n)));
    return true;
  };
  const duplicateNote = async (id) => {
    const original = notes.find((n) => n.id === id);
    if (!original) return null;
    return createNote({
      title: `${original.title || 'Untitled Note'} (Copy)`,
      content: original.content,
      color: original.color,
    });
  };

  // creating the reminder 
  const addReminder = async ({ title, date, time, noteId = null }) => {
    const reminder_at = date ? new Date(`${date}T${time || '09:00'}:00`).toISOString() : null;
    const created = await apiRequest('/todos', {
      method: 'POST',
      body: JSON.stringify({
        task_text: title.trim(),
        reminder_at,
        note_id: noteId,
      }),
    });
    const mapped = {
      ...mapBackendTodoToReminder(created),
      date: date || '',
      time: time || '09:00',
    };
    setReminders((prev) => [mapped, ...prev]);
    return mapped;
  };
  //updating the reminder
  const updateReminder = async (id, updates) => {
    const payload = {};
    let nextDate;
    let nextTime;
    if (updates.title !== undefined) payload.task_text = updates.title;
    if (updates.completed !== undefined) payload.is_completed = updates.completed;
    if (updates.date !== undefined || updates.time !== undefined) {
      const current = reminders.find((r) => r.id === id);
      nextDate = updates.date ?? current?.date;
      nextTime = updates.time ?? current?.time ?? '09:00';
      payload.reminder_at = nextDate ? new Date(`${nextDate}T${nextTime}:00`).toISOString() : null;
    }
    const updated = await apiRequest(`/todos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const mapped = {
      ...mapBackendTodoToReminder(updated),
      ...(nextDate !== undefined ? { date: nextDate } : {}),
      ...(nextTime !== undefined ? { time: nextTime } : {}),
    };
    setReminders((prev) => prev.map((r) => (r.id === id ? mapped : r)));
  };
  // deleting the reminder by id
  const deleteReminder = async (id) => {
    await apiRequest(`/todos/${id}`, { method: 'DELETE' });
    const target = reminders.find((r) => r.id === id);
    setReminders((prev) => prev.filter((r) => r.id !== id));
    if (target) {
      setDeletedTodos((prev) => [{ ...target, deletedAt: new Date().toISOString() }, ...prev]);
    }
  };
  //restoring the deleted reminder by id
  const restoreReminder = async (id) => {
    const res = await apiRequest(`/trash/todos/${id}/restore`, { method: 'PUT' });
    const target = deletedTodos.find((r) => r.id === id);
    setDeletedTodos((prev) => prev.filter((r) => r.id !== id));
    const restored = res.item ? mapBackendTodoToReminder(res.item) : target;
    if (restored) {
      setReminders((prev) => [restored, ...prev]);
    }
  };
  // permanently deleting the reminder from recycle bin
  const permanentlyDeleteReminder = async (id) => {
    await apiRequest(`/trash/todos/${id}`, { method: 'DELETE' });
    setDeletedTodos((prev) => prev.filter((r) => r.id !== id));
  };
  const toggleReminderComplete = async (id) => {
    const target = reminders.find((r) => r.id === id);
    if (!target) return;
    await updateReminder(id, { completed: !target.completed });
  };
  const activeNotes = useMemo(
    () =>
      notes
        .filter((n) => n.status === 'active' && !n.isLocked)
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned)),
    [notes]
  );
  const favoriteNotes = useMemo(
    () =>
      notes
        .filter((n) => n.isFavorite && n.status === 'active' && !n.isLocked)
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned)),
    [notes]
  );
  const archivedNotes = useMemo(
    () => notes.filter((n) => n.status === 'archived' && !n.isLocked),
    [notes]
  );
  const lockedNotes = useMemo(
    () => notes.filter((n) => n.isLocked && n.status !== 'deleted'),
    [notes]
  );
  const deletedNotes = useMemo(
    () => notes.filter((n) => n.status === 'deleted'),
    [notes]
  );
  const stats = useMemo(
    () => ({
      totalNotes: notes.filter((n) => n.status !== 'deleted').length,
      activeNotes: activeNotes.length,
      favoriteNotes: favoriteNotes.length,
      archivedNotes: archivedNotes.length,
      lockedNotes: lockedNotes.length,
      totalReminders: reminders.length,
      upcomingReminders: reminders.filter((r) => !r.completed).length,
    }),
    [notes, activeNotes.length, favoriteNotes.length, archivedNotes.length, lockedNotes.length, reminders]
  );
  //filtering notes by queries
  const filterNotesByQuery = (list, query = searchQuery) => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((note) => {
      const titleMatch = (note.title || '').toLowerCase().includes(q);
      if (note.isLocked) {
        return titleMatch || 'private note'.includes(q);
      }
      const plain = stripHtml(note.content || '').toLowerCase();
      return titleMatch || plain.includes(q);
    });
  };
  return (
    <NotesContext.Provider
      value={{
        notes,
        activeNotes,
        favoriteNotes,
        archivedNotes,
        lockedNotes,
        deletedNotes,
        deletedTodos,
        reminders,
        stats,
        searchQuery,
        setSearchQuery,
        filterNotesByQuery,
        createNote,
        updateNote,
        togglePinNote,
        toggleFavoriteNote,
        archiveNote,
        restoreNote,
        softDeleteNote,
        permanentlyDeleteNote,
        emptyRecycleBin,
        lockNote,
        verifyNotePassword,
        unlockNote,
        duplicateNote,
        addReminder,
        updateReminder,
        deleteReminder,
        restoreReminder,
        permanentlyDeleteReminder,
        toggleReminderComplete,
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

// Hook to access notes and reminders state
export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) throw new Error('useNotes must be used inside NotesProvider');
  return ctx;
}
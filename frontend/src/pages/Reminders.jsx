import React, { useMemo, useState } from 'react';
import { Bell, Calendar, CheckCircle2, Circle, Clock, Edit2, Plus, Trash2 } from 'lucide-react';
import ReminderModal from '../components/ReminderModal';
import { useNotes } from '../context/NotesContext';
export default function Reminders() { // Manages todos and scheduled reminders
  const {
    reminders,
    addReminder,
    updateReminder,
    deleteReminder,
    toggleReminderComplete,
  } = useNotes();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const sortedReminders = useMemo(() => {
    return [...reminders].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`);
    });
  }, [reminders]);
  const upcomingCount = reminders.filter((r) => !r.completed).length;
  const handleOpenCreate = () => { // Opens modal to create a new reminder
    setEditingReminder(null);
    setModalOpen(true);
  };
  const handleOpenEdit = (reminder) => { // Opens modal prefilled with selected reminder
    setEditingReminder(reminder);
    setModalOpen(true);
  };
  const handleSave = async (data) => { // Creates or updates reminder on save
    if (editingReminder) {
      await updateReminder(editingReminder.id, data);
    } else {
      await addReminder(data);
    }
  };
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reminders</h1>
          <p className="page-subtitle">
            {upcomingCount} upcoming · {reminders.length} total
          </p>
        </div>

        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
            <Plus size={18} />
            <span>Add Reminder</span>
          </button>
        </div>
      </div>
      {sortedReminders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Bell size={34} />
          </div>
          <h3>No reminders yet</h3>
          <p>Create reminders with dates and times to stay on top of important notes and deadlines.</p>
          <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
            <Plus size={18} />
            <span>Create Reminder</span>
          </button>
        </div>
      ) : (
        <div className="reminders-list">
          {sortedReminders.map((rem) => (
            <div
              key={rem.id}
              className={`reminder-card ${rem.completed ? 'reminder-card--done' : ''}`}
            >
              <button
                type="button"
                className="reminder-check-btn"
                onClick={() => toggleReminderComplete(rem.id)}
                title={rem.completed ? 'Mark as upcoming' : 'Mark as completed'}
                aria-label={rem.completed ? 'Mark as upcoming' : 'Mark as completed'}
              >
                {rem.completed ? (
                  <CheckCircle2 size={22} className="check-done" />
                ) : (
                  <Circle size={22} />
                )}
              </button>
              <div className="reminder-body">
                <div className="reminder-title">{rem.title}</div>
                <div className="reminder-meta">
                  {rem.date && (
                    <span>
                      <Calendar size={14} />
                      <span>{rem.date}</span>
                    </span>
                  )}
                  {rem.time && (
                    <span>
                      <Clock size={14} />
                      <span>{rem.time}</span>
                    </span>
                  )}
                  {rem.completed && <span className="reminder-status-tag">Completed</span>}
                </div>
              </div>
              <div className="reminder-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => handleOpenEdit(rem)}
                  title="Edit reminder"
                  aria-label="Edit reminder"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  onClick={() => deleteReminder(rem.id)}
                  title="Delete reminder"
                  aria-label="Delete reminder"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <ReminderModal
        isOpen={modalOpen}
        initialReminder={editingReminder}
        onSave={handleSave}
        onClose={() => {
          setModalOpen(false);
          setEditingReminder(null);
        }}
      />
    </section>
  );
}
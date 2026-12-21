import React, { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
// modal form to create or edit reminder
export default function ReminderModal({
  isOpen,
  initialReminder = null,
  defaultTitle = '',
  onSave,
  onClose,
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialReminder) {
      setTitle(initialReminder.title || '');
      setDate(initialReminder.date || '');
      setTime(initialReminder.time || '');
    } else {
      const today = new Date().toISOString().split('T')[0];
      setTitle(defaultTitle || '');
      setDate(today);
      setTime('09:00');
    }
  }, [isOpen, initialReminder, defaultTitle]);
  if (!isOpen) return null;
  const handleSubmit = (e) => { // Validates date/time fields and saves reminder
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a reminder title.');
      return;
    }
    if (!date) {
      setError('Please select a date.');
      return;
    }
    if (!time) {
      setError('Please select a time.');
      return;
    }
    onSave({ title: title.trim(), date, time });
    onClose();
  };
  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="modal-icon-badge">
              <BellRing size={20} />
            </span>
            <div>
              <h3>{initialReminder ? 'Edit Reminder' : 'Set Reminder'}</h3>
              <p className="modal-desc">Schedule a reminder so you never miss an important note.</p>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-alert form-alert--error">{error}</div>}
          <div className="form-group">
            <label htmlFor="reminder-title-input">Reminder Title</label>
            <input
              id="reminder-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Submit quarterly report"
              autoFocus
            />
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="reminder-date-input">Select Date</label>
              <input
                id="reminder-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="reminder-time-input">Select Time</label>
              <input
                id="reminder-time-input"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {initialReminder ? 'Update Reminder' : 'Save Reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

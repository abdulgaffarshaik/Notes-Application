import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Calendar,
  Clock,
  Edit3,
  ExternalLink,
  Lock,
  MoreVertical,
  Pin,
  RotateCcw,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import { formatDateOnly, formatDateTime, stripHtml } from '../utils/storage';

/*Displays a single note privew with pin, favourite, lock, archive, and delete*/
export default function NoteCard({
  note,
  viewMode = 'grid',
  variant = 'active', // 'active' | 'archived' | 'locked' | 'deleted'
  onOpen,
  onEdit,
  onArchive,
  onRestore,
  onLock,
  onUnlock,
  onTogglePin,
  onToggleFavorite,
  onDelete,
  onPermanentDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    const onOutside = (e) => { // Closes card action menu when clicking outside
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);
  const isCustomColor = note.color && note.color.toLowerCase() !== '#ffffff';
  const cardStyle = isCustomColor
    ? { backgroundColor: note.color, color: '#24212D' }
    : undefined;
  const previewText = note.isLocked
    ? 'Private content hidden. Enter password to unlock and read this note.'
    : stripHtml(note.content) || 'No content yet. Click to start writing...';
  const handleAction = (e, fn) => { // Stops card click propagation and runs menu action
    e.stopPropagation();
    setMenuOpen(false);
    if (fn) fn(note);
  };
  return (
    <article
      className={`note-card ${viewMode === 'list' ? 'note-card--list' : ''} ${
        isCustomColor ? 'note-card--tinted' : ''
      } ${note.isLocked ? 'note-card--locked' : ''}`}
      style={cardStyle}
      onClick={() => onOpen && onOpen(note)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen && onOpen(note);
        }}}>
      <div className="note-card-top">
        <div className="note-card-title-wrap">
          <div className="note-card-badges">
            {note.category && (
              <span className="note-category-pill">{note.category}</span>
            )}
            {note.isPinned && (
              <span className="note-pin-pill" title="Pinned">
                <Pin size={11} />
                <span>Pinned</span>
              </span>
            )}
            {note.isLocked && (
              <span className="note-lock-pill" title="Password protected">
                <Lock size={13} />
                <span>Locked</span>
              </span>
            )}
          </div>
          <h3 className="note-card-title">
            {note.isLocked ? note.title || 'Private Note' : note.title || 'Untitled Note'}
          </h3>
        </div>
        <div className="note-card-menu-wrap" ref={menuRef} onClick={(e) => e.stopPropagation()}>
          {variant === 'active' && (
            <>
              {onTogglePin && (
                <button
                  type="button"
                  className={`icon-btn note-card-quick-btn ${note.isPinned ? 'is-pinned' : ''}`}
                  onClick={(e) => handleAction(e, onTogglePin)}
                  title={note.isPinned ? 'Unpin note' : 'Pin note'}
                  aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                >
                  <Pin size={15} />
                </button>
              )}
              {onToggleFavorite && (
                <button
                  type="button"
                  className={`icon-btn note-card-quick-btn ${note.isFavorite ? 'is-favorite' : ''}`}
                  onClick={(e) => handleAction(e, onToggleFavorite)}
                  title={note.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  aria-label={note.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Star size={15} fill={note.isFavorite ? 'currentColor' : 'none'} />
                </button>
              )}
            </>
          )}
          <button
            type="button"
            className="icon-btn note-card-menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Note actions"
            aria-expanded={menuOpen}>
            <MoreVertical size={17} />
          </button>
          {menuOpen && (
            <div className="dropdown-menu dropdown-menu--card" role="menu">
              {variant === 'active' && (
                <>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onOpen)}>
                    <ExternalLink size={15} />
                    <span>Open Note</span>
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onEdit)}>
                    <Edit3 size={15} />
                    <span>Edit Note</span>
                  </button>
                  {onTogglePin && (
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={(e) => handleAction(e, onTogglePin)}>
                      <Pin size={15} />
                      <span>{note.isPinned ? 'Unpin Note' : 'Pin Note'}</span>
                    </button>
                  )}
                  {onToggleFavorite && (
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={(e) => handleAction(e, onToggleFavorite)}>
                      <Star size={15} />
                      <span>{note.isFavorite ? 'Remove Favorite' : 'Add to Favorites'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onArchive)}>
                    <Archive size={15} />
                    <span>Archive Note</span>
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onLock)}>
                    <Lock size={15} />
                    <span>Lock Note</span>
                  </button>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item dropdown-item--danger"
                    onClick={(e) => handleAction(e, onDelete)}>
                    <Trash2 size={15} />
                    <span>Delete Note</span>
                  </button></>
              )}
              {variant === 'archived' && (
                <>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onOpen)}>
                    <ExternalLink size={15} />
                    <span>Open Note</span>
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onRestore)}>
                    <RotateCcw size={15} />
                    <span>Restore Note</span>
                  </button>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item dropdown-item--danger"
                    onClick={(e) => handleAction(e, onPermanentDelete)}>
                    <Trash2 size={15} />
                    <span>Permanently Delete</span>
                  </button>
                </>
              )}
              {variant === 'locked' && (
                <>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onOpen)}>
                    <ExternalLink size={15} />
                    <span>Open Note</span>
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onUnlock)}>
                    <Unlock size={15} />
                    <span>Unlock Note</span>
                  </button>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item dropdown-item--danger"
                    onClick={(e) => handleAction(e, onDelete)}>
                    <Trash2 size={15} />
                    <span>Delete Note</span>
                  </button>
                </>
              )}
              {variant === 'deleted' && (
                <>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={(e) => handleAction(e, onRestore)}>
                    <RotateCcw size={15} />
                    <span>Restore Note</span>
                  </button>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item dropdown-item--danger"
                    onClick={(e) => handleAction(e, onPermanentDelete)}>
                    <Trash2 size={15} />
                    <span>Permanently Delete</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div></div>
      <p className={`note-card-preview ${note.isLocked ? 'note-card-preview--locked' : ''}`}>
        {previewText}
      </p>
      <div className="note-card-footer">
        <span className="note-card-date" title={`Created: ${formatDateTime(note.createdAt)}`}>
          <Calendar size={13} />
          <span>Created {formatDateOnly(note.createdAt)}</span>
        </span>
        {variant === 'archived' && note.archivedAt ? (
          <span className="note-card-date">
            <Archive size={13} />
            <span>Archived {formatDateOnly(note.archivedAt)}</span>
          </span>
        ) : variant === 'deleted' && note.deletedAt ? (
          <span className="note-card-date">
            <Trash2 size={13} />
            <span>Deleted {formatDateOnly(note.deletedAt)}</span>
          </span>
        ) : (
          <span className="note-card-date" title={`Updated: ${formatDateTime(note.updatedAt)}`}>
            <Clock size={13} />
            <span>Updated {formatDateOnly(note.updatedAt)}</span>
          </span>
        )}
      </div>
    </article>
  );
}

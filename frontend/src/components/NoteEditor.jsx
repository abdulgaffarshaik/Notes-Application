import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Extension } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import {
  ArrowLeft,
  BellPlus,
  Check,
  CheckSquare,
  Copy,
  FileDown,
  Lock,
  MoreVertical,
  Palette,
  Pin,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import Toolbar from './Toolbar';
import ColorPicker from './ColorPicker';
import PasswordModal from './PasswordModal';
import ReminderModal from './ReminderModal';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';
import { formatDateTime, getImageFromIDB, saveImageToIDB } from '../utils/storage';
import { exportNoteToPDF } from '../utils/pdfGenerator';
const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() {
    return { types: ['textStyle'] };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}` };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (fontSize) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    };
  },
});
function ResizableImageView({ node, updateAttributes, deleteNode, selected }) { // Custom TipTap image node view with drag-to-resize handle and delete button
  const [resolvedSrc, setResolvedSrc] = useState('');
  const imgRef = useRef(null);
  const width = node.attrs.width || 380;
  useEffect(() => {
    let active = true;
    getImageFromIDB(node.attrs.src).then((url) => {
      if (active) setResolvedSrc(url);
    });
    return () => {
      active = false;
    };
  }, [node.attrs.src]);
  const startResize = (e) => { // Starts mouse drag tracking for image resizing
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startWidth = imgRef.current?.getBoundingClientRect().width || Number(width) || 380;

    const onMouseMove = (moveEvent) => { // Updates image width dynamically while dragging
      const nextWidth = Math.max(120, Math.min(920, Math.round(startWidth + (moveEvent.clientX - startX))));
      updateAttributes({ width: nextWidth });
    };

    const onMouseUp = () => { // Stops image resize listeners on mouse release
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };
  return (
    <NodeViewWrapper className={`resizable-image-node ${selected ? 'is-selected' : ''}`}>
      <div className="resizable-image-box" style={{ width: `${width}px`, maxWidth: '100%' }}>
        {resolvedSrc ? (
          <img
            ref={imgRef}
            src={resolvedSrc}
            alt={node.attrs.alt || 'Uploaded note image'}
            draggable={false}
          />
        ) : (
          <div className="resizable-image-loading">Loading image...</div>
        )}
        <div className="image-node-controls" contentEditable={false}>
          <button type="button" onClick={() => updateAttributes({ width: 220 })} title="Small">
            S
          </button>
          <button type="button" onClick={() => updateAttributes({ width: 380 })} title="Medium">
            M
          </button>
          <button type="button" onClick={() => updateAttributes({ width: 560 })} title="Large">
            L
          </button>
          <button type="button" onClick={() => updateAttributes({ width: 800 })} title="Full">
            Full
          </button>
          <button
            type="button"
            className="image-remove-btn"
            onClick={deleteNode}
            title="Remove image"
            aria-label="Remove image"
          >
            <X size={13} />
          </button>
        </div>

        <div
          className="image-resize-handle"
          onMouseDown={startResize}
          title="Drag to resize image"
          contentEditable={false}
        />
      </div>
    </NodeViewWrapper>
  );
}
const ResizableImage = ImageExtension.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: 380,
        parseHTML: (element) => {
          const w = element.getAttribute('width') || element.style.width;
          const num = parseInt(w, 10);
          return Number.isNaN(num) ? 380 : num;
        },
        renderHTML: (attributes) => ({
          width: attributes.width,
          style: `width: ${attributes.width}px; max-width: 100%;`,
        }),
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});
const NOTE_CATEGORIES = ['General', 'Work', 'Personal', 'Ideas', 'Study', 'Tasks'];

//text editor for creating and updating notes with categories, colors, and pdf export 
export default function NoteEditor({ existingNote = null }) {
  const navigate = useNavigate();
  const { verifyAccountPassword } = useAuth();
  const {
    createNote,
    updateNote,
    softDeleteNote,
    lockNote,
    duplicateNote,
    addReminder,
  } = useNotes();
  const [noteId, setNoteId] = useState(existingNote?.id || null);
  const [title, setTitle] = useState(existingNote?.title || '');
  const [color, setColor] = useState(existingNote?.color || '#FFFFFF');
  const [category, setCategory] = useState(existingNote?.category || 'General');
  const [isPinned, setIsPinned] = useState(Boolean(existingNote?.isPinned));
  const [isFavorite, setIsFavorite] = useState(Boolean(existingNote?.isFavorite));
  const [saveState, setSaveState] = useState(existingNote ? 'Saved' : 'Draft');
  const [menuOpen, setMenuOpen] = useState(false);
  const [colorPanelOpen, setColorPanelOpen] = useState(false);
  const [lockModalOpen, setLockModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const menuRef = useRef(null);
  const noteIdRef = useRef(existingNote?.id || null);
  const creatingPromiseRef = useRef(null);
  const titleRef = useRef(existingNote?.title || '');
  const colorRef = useRef(existingNote?.color || '#FFFFFF');
  const categoryRef = useRef(existingNote?.category || 'General');
  const isPinnedRef = useRef(Boolean(existingNote?.isPinned));
  const isFavoriteRef = useRef(Boolean(existingNote?.isFavorite));
  const saveTimerRef = useRef(null);
  useEffect(() => {
    noteIdRef.current = noteId;
  }, [noteId]);
  useEffect(() => {
    titleRef.current = title;
  }, [title]);
  useEffect(() => {
    colorRef.current = color;
  }, [color]);
  const showToast = (message, type = 'success') => { // Shows a temporary status toast notification
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  };
  useEffect(() => {
    const onOutside = (e) => { // Closes the editor more-actions dropdown on outside click
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      FontSize,
      Color,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({
        openOnClick: true,
        HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
      }),
      ResizableImage.configure({ inline: false, allowBase64: true }),
      Placeholder.configure({
        placeholder: 'Start writing your note... Supports rich formatting, symbols (∑, π, √, →), lists, links, and images.',
      }),
    ],
    content: existingNote?.content || '',
    onUpdate: ({ editor: ed }) => {
      scheduleAutoSave(titleRef.current, ed.getHTML(), colorRef.current);
    },
  });
  useEffect(() => {
    if (existingNote) {
      setNoteId(existingNote.id);
      noteIdRef.current = existingNote.id;
      setTitle(existingNote.title || '');
      titleRef.current = existingNote.title || '';
      setColor(existingNote.color || '#FFFFFF');
      colorRef.current = existingNote.color || '#FFFFFF';
      setCategory(existingNote.category || 'General');
      categoryRef.current = existingNote.category || 'General';
      setIsPinned(Boolean(existingNote.isPinned));
      isPinnedRef.current = Boolean(existingNote.isPinned);
      setIsFavorite(Boolean(existingNote.isFavorite));
      isFavoriteRef.current = Boolean(existingNote.isFavorite);
      setSaveState('Saved');
      if (editor && editor.getHTML() !== existingNote.content) {
        editor.commands.setContent(existingNote.content || '', false);
      }
    }
  }, [existingNote?.id]);
  const persistCurrentNote = async (nextTitle, nextContent, nextColor, forceCreate = false) => { // Creates or updates the note on the backend
    const hasMeaningfulData =
      nextTitle.trim().length > 0 ||
      nextContent.replace(/<[^>]+>/g, '').trim().length > 0 ||
      nextContent.includes('<img');
    try {
      if (!noteIdRef.current && creatingPromiseRef.current) {
        await creatingPromiseRef.current;
      }
      if (!noteIdRef.current) {
        if (!hasMeaningfulData && !forceCreate) {
          setSaveState('Draft');
          return null;
        }
        creatingPromiseRef.current = createNote({
          title: nextTitle,
          content: nextContent,
          color: nextColor,
          category: categoryRef.current,
          isPinned: isPinnedRef.current,
          isFavorite: isFavoriteRef.current,
        });
        const created = await creatingPromiseRef.current;
        creatingPromiseRef.current = null;
        noteIdRef.current = created.id;
        setNoteId(created.id);
        setSaveState('Saved');
        return created.id;
      }
      await updateNote(noteIdRef.current, {
        title: nextTitle.trim() || 'Untitled Note',
        content: nextContent,
        color: nextColor,
        category: categoryRef.current,
        isPinned: isPinnedRef.current,
        isFavorite: isFavoriteRef.current,
      });
      setSaveState('Saved');
      return noteIdRef.current;
    } catch (err) {
      creatingPromiseRef.current = null;
      setSaveState('Error');
      console.error('Save failed:', err);
      return noteIdRef.current;
    }
  };
  const scheduleAutoSave = (nextTitle, nextContent, nextColor) => { // Debounces autosave after title or content edits
    setSaveState('Saving...');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      persistCurrentNote(nextTitle, nextContent, nextColor, false);
    }, 600);
  };
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);
  const handleTitleChange = (e) => { // Updates title state and triggers autosave
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    titleRef.current = nextTitle;
    if (editor) {
      scheduleAutoSave(nextTitle, editor.getHTML(), colorRef.current);
    }
  };
  const handleColorChange = async (nextColor) => { // Applies selected background color and saves
    setColor(nextColor);
    colorRef.current = nextColor;
    if (editor) {
      await persistCurrentNote(titleRef.current, editor.getHTML(), nextColor, Boolean(noteIdRef.current));
    }
  };
  const handleCategoryChange = async (e) => { // Updates note category and saves
    const nextCat = e.target.value;
    setCategory(nextCat);
    categoryRef.current = nextCat;
    if (editor) {
      await persistCurrentNote(titleRef.current, editor.getHTML(), colorRef.current, Boolean(noteIdRef.current));
    }
  };
  const handleTogglePin = async () => { // Toggles pin state for the current note
    const next = !isPinnedRef.current;
    setIsPinned(next);
    isPinnedRef.current = next;
    if (editor) {
      await persistCurrentNote(titleRef.current, editor.getHTML(), colorRef.current, Boolean(noteIdRef.current));
    }
  };
  const handleToggleFavorite = async () => {
    const next = !isFavoriteRef.current;
    setIsFavorite(next);
    isFavoriteRef.current = next;
    if (editor) {
      await persistCurrentNote(titleRef.current, editor.getHTML(), colorRef.current, Boolean(noteIdRef.current));
    }
  };
  const handleManualSave = async () => {
    if (!editor) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await persistCurrentNote(titleRef.current, editor.getHTML(), colorRef.current, true);
    showToast('Note saved successfully!');
  };
  const handleUploadImages = async (files) => {
    if (!editor) return;
    let uploadedCount = 0;
    for (const file of files) {
      try {
        const { src } = await saveImageToIDB(file);
        editor.chain().focus().setImage({ src, alt: file.name, width: 380 }).run();
        uploadedCount += 1;
      } catch (err) {
        showToast(err.message || `Could not upload ${file.name}`, 'error');
      }
    }
    if (uploadedCount > 0) {
      showToast(
        uploadedCount === 1
          ? 'Image added to note.'
          : `${uploadedCount} images added to note.`
      );
    }
  };
  const ensureNoteSavedBeforeAction = async () => {
    if (!editor) return null;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    return persistCurrentNote(titleRef.current, editor.getHTML(), colorRef.current, true);
  };
  const handleExportPDF = async () => { // Exports current note content as a PDF download
    setMenuOpen(false);
    if (!editor) return;
    try {
      await exportNoteToPDF({
        title: titleRef.current || 'Untitled Note',
        content: editor.getHTML(),
        createdAt: existingNote?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      showToast('Note downloaded as PDF.');
    } catch {
      showToast('Failed to generate PDF. Please try again.', 'error');
    }
  };
  const handleSelectAll = () => { // Selects all content inside the editor
    setMenuOpen(false);
    editor?.chain().focus().selectAll().run();
  };
  const handleDuplicate = async () => { // Duplicates current note and opens the copy
    setMenuOpen(false);
    const id = await ensureNoteSavedBeforeAction();
    if (!id) return;
    const copy = await duplicateNote(id);
    if (copy) {
      showToast('Note duplicated!');
      navigate(`/dashboard/note/${copy.id}`);
    }
  };
  const handleLockConfirm = async (password) => { // Locks the note with entered password and redirects
    const id = await ensureNoteSavedBeforeAction();
    if (!id) return false;
    await lockNote(id, password);
    showToast('Note locked and moved to Locked Notes.');
    navigate('/dashboard/locked');
    return true;
  };
  const handleDeleteConfirm = async (password) => { // Verifies password (for non-Google users) and moves note to trash
    const valid = await verifyAccountPassword(password);
    if (!valid) return false;
    const id = await ensureNoteSavedBeforeAction();
    if (id) {
      await softDeleteNote(id);
    }
    navigate('/dashboard');
    return true;
  };
  const handleSaveReminder = async ({ title: remTitle, date, time }) => { // Links a new reminder to the current note
    const id = await ensureNoteSavedBeforeAction();
    await addReminder({ title: remTitle, date, time, noteId: id });
    showToast('Reminder scheduled!');
  };
  const isTinted = color && color.toLowerCase() !== '#ffffff';
  return (
    <div className="editor-page">
      {toast && (
        <div className={`toast-banner toast-banner--${toast.type}`}>
          <span>{toast.message}</span>
        </div>
      )}

      <div
        className={`editor-shell ${isTinted ? 'editor-shell--tinted' : ''}`}
        style={isTinted ? { backgroundColor: color, color: '#24212D' } : undefined}
      >
        {/* Editor Top Action Bar */}
        <div className="editor-topbar">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(-1)}>
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
          <div className="editor-topbar-right">
            <select
              className="editor-category-select"
              value={category}
              onChange={handleCategoryChange}
              aria-label="Note category"
              title="Note category"
            >
              {NOTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={`icon-btn ${isPinned ? 'is-pinned' : ''}`}
              title={isPinned ? 'Unpin Note' : 'Pin Note'}
              aria-label={isPinned ? 'Unpin Note' : 'Pin Note'}
              onClick={handleTogglePin}>
              <Pin size={17} />
            </button>
            <button
              type="button"
              className={`icon-btn ${isFavorite ? 'is-favorite' : ''}`}
              title={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
              aria-label={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
              onClick={handleToggleFavorite}>
              <Star size={17} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
            <span className="editor-save-pill">
              <Check size={13} />
              <span>{saveState}</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              title="Change Background Color"
              aria-label="Change Background Color"
              onClick={() => setColorPanelOpen((v) => !v)}>
              <Palette size={18} />
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleManualSave}>
              <Save size={15} />
              <span>Save Note</span>
            </button>
            {/* Three-Dot Menu */}
            <div className="editor-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Note options menu"
                aria-expanded={menuOpen}>
                <MoreVertical size={19} />
              </button>
              {menuOpen && (
                <div className="dropdown-menu dropdown-menu--editor" role="menu">
                  <button type="button" className="dropdown-item" onClick={handleExportPDF}>
                    <FileDown size={15} />
                    <span>Convert to PDF</span>
                  </button>
                  <button type="button" className="dropdown-item" onClick={handleSelectAll}>
                    <CheckSquare size={15} />
                    <span>Select All</span>
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      setLockModalOpen(true);
                    }}>
                    <Lock size={15} />
                    <span>Lock Note</span>
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      setColorPanelOpen((v) => !v);
                    }}>
                    <Palette size={15} />
                    <span>Change Background Color</span>
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      setReminderModalOpen(true);
                    }}>
                    <BellPlus size={15} />
                    <span>Set Reminder</span>
                  </button>
                  <button type="button" className="dropdown-item" onClick={handleDuplicate}>
                    <Copy size={15} />
                    <span>Duplicate Note</span>
                  </button>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item dropdown-item--danger"
                    onClick={() => {
                      setMenuOpen(false);
                      setDeleteModalOpen(true);
                    }}>
                    <Trash2 size={15} />
                    <span>Delete Note</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        {/* Background Color Picker Popover */}
        {colorPanelOpen && (
          <div className="editor-color-bar">
            <span className="editor-color-label">Note Color:</span>
            <ColorPicker value={color} onChange={handleColorChange} compact />
          </div>
        )}
        {/* Note Title */}
        <div className="editor-title-section">
          <input
            type="text"
            className="editor-title-input"
            value={title}
            onChange={handleTitleChange}
            placeholder="Enter your note title..."
            aria-label="Note title"/>
          {existingNote && (
            <div className="editor-timestamps">
              Created {formatDateTime(existingNote.createdAt)} · Last updated{' '}
              {formatDateTime(existingNote.updatedAt)}
            </div>
          )}
        </div>
        {/* Formatting Toolbar */}
        <Toolbar editor={editor} onUploadImages={handleUploadImages} />
        {/* Rich Text Writing Area */}
        <div className="editor-content-area" onClick={() => editor?.commands.focus()}>
          <EditorContent editor={editor} />
        </div>
      </div>
      {/* Lock Note Password Modal */}
      <PasswordModal
        isOpen={lockModalOpen}
        mode="create"
        title="Lock Note"
        description="Set a password to protect this note and move it to Locked Notes."
        confirmLabel="Lock Note"
        helperText="Demo note: browser-only password hashing is for demonstration and is not production-grade encryption."
        onConfirm={handleLockConfirm}
        onClose={() => setLockModalOpen(false)}/>
      {/* Delete Note Password Confirmation Modal */}
      <PasswordModal
        isOpen={deleteModalOpen}
        mode="confirm-delete"
        title="Move Note to Recycle Bin"
        description="Enter your account password to confirm moving this note to the Recycle Bin."
        confirmLabel="Delete Note"
        danger
        helperText="Tip: Use the password you signed in."
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteModalOpen(false)}/>
      {/* Set Reminder Modal */}
      <ReminderModal
        isOpen={reminderModalOpen}
        defaultTitle={title || 'Review note'}
        onSave={handleSaveReminder}
        onClose={() => setReminderModalOpen(false)}/>
    </div>
  );
}
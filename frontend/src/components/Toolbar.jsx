import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react';
const FONT_SIZES = ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px'];
export default function Toolbar({ editor, onUploadImages, disabled = false }) { // text formatting bar for TipTap editor
  const fileInputRef = useRef(null);
  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  if (!editor) return null;
  const currentFontSize = editor.getAttributes('textStyle').fontSize || '16px';
  const currentColor = editor.getAttributes('textStyle').color || '#24212D';
  // Opens inline URL input for adding a hyperlink
  const handleOpenLinkBar = () => {
    const previousUrl = editor.getAttributes('link').href || '';
    setLinkUrl(previousUrl);
    setLinkBarOpen((v) => !v);
  };
  // Applies or removes link on selected editor text
  const handleApplyLink = (e) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      const normalized = /^https?:\/\//i.test(trimmed) || trimmed.startsWith('mailto:')
        ? trimmed
        : `https://${trimmed}`;
      editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run();
    }
    setLinkBarOpen(false);
  };
  // Passes selected image files to the editor upload handler
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0 && onUploadImages) {
      onUploadImages(files);
    }
    e.target.value = '';
  };
  return (
    <div className="editor-toolbar-wrap">
      <div className="editor-toolbar" role="toolbar" aria-label="Text formatting toolbar">
        {/* Bold, Italic, Underline */}
        <div className="toolbar-group">
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive('bold') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleBold().run()}
            disabled={disabled}
            title="Bold (Ctrl+B)"
            aria-label="Bold"
          >
            <Bold size={16} />
          </button>
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive('italic') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            disabled={disabled}
            title="Italic (Ctrl+I)"
            aria-label="Italic"
          >
            <Italic size={16} />
          </button>
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive('underline') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            disabled={disabled}
            title="Underline (Ctrl+U)"
            aria-label="Underline"
          >
            <Underline size={16} />
          </button>
        </div>
        <span className="toolbar-divider" />
        {/* Font Size Selector */}
        <div className="toolbar-group">
          <select
            className="toolbar-select"
            value={currentFontSize}
            onChange={(e) => editor.chain().focus().setFontSize(e.target.value).run()}
            disabled={disabled}
            title="Font Size"
            aria-label="Font size"
          >
            {FONT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          {/* Text Color */}
          <label className="toolbar-color-btn" title="Text Color" aria-label="Text color">
            <span className="toolbar-color-letter">A</span>
            <span
              className="toolbar-color-bar"
              style={{ backgroundColor: currentColor }}
            />
            <input
              type="color"
              value={currentColor.startsWith('#') ? currentColor : '#24212D'}
              onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
              disabled={disabled}
              className="sr-only-color-input"
            />
          </label>
        </div>
        <span className="toolbar-divider" />
        {/* Text Alignment */}
        <div className="toolbar-group">
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive({ textAlign: 'left' }) ? 'active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            disabled={disabled}
            title="Align Left"
            aria-label="Align Left"
          >
            <AlignLeft size={16} />
          </button>
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive({ textAlign: 'center' }) ? 'active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            disabled={disabled}
            title="Align Center"
            aria-label="Align Center"
          >
            <AlignCenter size={16} />
          </button>
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive({ textAlign: 'right' }) ? 'active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            disabled={disabled}
            title="Align Right"
            aria-label="Align Right"
          >
            <AlignRight size={16} />
          </button>
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive({ textAlign: 'justify' }) ? 'active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('justify').run()}
            disabled={disabled}
            title="Justify"
            aria-label="Justify"
          >
            <AlignJustify size={16} />
          </button>
        </div>
        <span className="toolbar-divider" />
        {/* Lists */}
        <div className="toolbar-group">
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive('bulletList') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            disabled={disabled}
            title="Bullet List"
            aria-label="Bullet List"
          >
            <List size={16} />
          </button>
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive('orderedList') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            disabled={disabled}
            title="Numbered List"
            aria-label="Numbered List"
          >
            <ListOrdered size={16} />
          </button>
        </div>
        <span className="toolbar-divider" />
        {/* Hyperlink & Image Upload */}
        <div className="toolbar-group">
          <button
            type="button"
            className={`toolbar-btn ${editor.isActive('link') ? 'active' : ''}`}
            onClick={handleOpenLinkBar}
            disabled={disabled}
            title="Insert or Edit Hyperlink"
            aria-label="Insert Hyperlink"
          >
            <Link2 size={16} />
          </button>
          {editor.isActive('link') && (
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => editor.chain().focus().unsetLink().run()}
              disabled={disabled}
              title="Remove Hyperlink"
              aria-label="Remove Hyperlink"
            >
              <Unlink size={16} />
            </button>
          )}
          <button
            type="button"
            className="toolbar-btn toolbar-btn--upload"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            title="Upload Images (PNG, JPG, JPEG, WebP)"
            aria-label="Upload Image"
          >
            <ImagePlus size={16} />
            <span className="toolbar-btn-label">Image</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            multiple
            onChange={handleFileChange}
            hidden
          />
        </div>
        <span className="toolbar-divider" />
        {/* Undo / Redo */}
        <div className="toolbar-group">
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={disabled || !editor.can().undo()}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={disabled || !editor.can().redo()}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 size={16} />
          </button>
        </div>
      </div>
      {linkBarOpen && (
        <form className="toolbar-link-popover" onSubmit={handleApplyLink}>
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            aria-label="Hyperlink URL"
            autoFocus
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Apply
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setLinkBarOpen(false)}>
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}

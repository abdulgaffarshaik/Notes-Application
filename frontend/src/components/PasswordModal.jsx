import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

//confirmation modal for note locking, unlocking, and permanent deletion
export default function PasswordModal({
  isOpen,
  mode = 'verify', // 'create'  'verify'  'confirm-delete'
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  helperText,
  onConfirm,
  onClose,
}) {
  const { user } = useAuth();
  const skipAccountPassword = mode === 'confirm-delete' && user?.hasPassword === false;
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setConfirmPassword('');
      setShowPwd(false);
      setError('');
      setSubmitting(false);
    }
  }, [isOpen, mode]);
  if (!isOpen) return null;
  const handleSubmit = async (e) => { // Validates input and submits modal confirmation callback
    e.preventDefault();
    setError('');
    if (!skipAccountPassword && !password.trim()) {
      setError('Please enter a password.');
      return;
    }
    if (mode === 'create') {
      if (password.length < 4) {
        setError('Password must be at least 4 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }
    setSubmitting(true);
    try {
      const result = await onConfirm(password);
      if (result === false) {
        setError('Incorrect password. Please try again.');
        setSubmitting(false);
        return;
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Verification failed. Please try again.');
      setSubmitting(false);
    }
  };
  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <span className={`modal-icon-badge ${danger ? 'danger' : ''}`}>
              {danger ? <ShieldAlert size={20} /> : <Lock size={20} />}
            </span>
            <div>
              <h3>{title}</h3>
              {skipAccountPassword ? (
                <p className="modal-desc">Are you sure you want to continue?</p>
              ) : (
                description && <p className="modal-desc">{description}</p>
              )}
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-alert form-alert--error">{error}</div>}
          {skipAccountPassword ? (
            <p className="modal-helper">
              Signed in with Google — click &quot;{confirmLabel}&quot; below to confirm.
            </p>
          ) : (
            <div className="form-group">
              <label htmlFor="modal-password-input">
                {mode === 'create' ? 'Create Note Password' : 'Password'}
              </label>
              <div className="input-with-icon">
                <input
                  id="modal-password-input"
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'create'
                      ? 'Enter a password for this note'
                      : 'Enter password to continue'
                  }
                  autoFocus
                />
                <button
                  type="button"
                  className="input-toggle-btn"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
          )}
          {mode === 'create' && (
            <div className="form-group">
              <label htmlFor="modal-confirm-password-input">Confirm Password</label>
              <input
                id="modal-confirm-password-input"
                type={showPwd ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter note password"
              />
            </div>
          )}
          {!skipAccountPassword && helperText && <p className="modal-helper">{helperText}</p>}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
              disabled={submitting}
            >
              {submitting ? 'Verifying...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

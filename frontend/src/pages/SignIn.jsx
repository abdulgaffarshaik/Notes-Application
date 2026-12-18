import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, KeyRound, LogIn, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRememberedEmail, setRememberedEmail } from '../utils/storage';
export default function SignIn() {
  const { signIn, resetPasswordDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(() => location.state?.email || getRememberedEmail());
  const [successMsg] = useState(() => location.state?.message || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn({ email, password, rememberMe });
      setRememberedEmail(rememberMe ? email.trim() : '');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };
  const handleFillDemo = () => {
    setEmail('demo@notespace.app');
    setPassword('Demo@1234');
    setError('');
  };
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');
    if (!resetEmail.trim()) {
      setResetError('Please enter your registered email.');
      return;
    }
    if (resetNewPwd.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    try {
      await resetPasswordDemo({ email: resetEmail, newPassword: resetNewPwd });
      setResetSuccess('Password updated! You can now sign in with your new password.');
      setEmail(resetEmail.trim());
      setPassword('');
    } catch (err) {
      setResetError(err.message || 'Could not reset password.');
    }
  };
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-icon-badge brand-icon-badge--lg" aria-hidden="true">
            <BookOpen size={20} />
          </span>
          <div>
            <h1 className="auth-app-name">NoteSpace</h1>
            <p className="auth-tagline">Organize thoughts, rich notes &amp; reminders</p>
          </div>
        </div>
        <div className="auth-heading">
          <h2>Welcome</h2>
          <p>Sign in to access your personal NoteSpace workspace.</p>
        </div>
        {successMsg && <div className="form-alert form-alert--success">{successMsg}</div>}
        {error && <div className="form-alert form-alert--error">{error}</div>}
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="signin-email">Email Address</label>
            <input
              id="signin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter Mail ID"
              autoComplete="email"/>
          </div>
          <div className="form-group">
            <label htmlFor="signin-password">Password</label>
            <div className="input-with-icon">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"/>
              <button
                type="button"
                className="input-toggle-btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <div className="auth-options-row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}/>
              <span>Remember Me</span>
            </label>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => {
                setResetEmail(email || '');
                setResetNewPwd('');
                setResetError('');
                setResetSuccess('');
                setForgotOpen(true);
              }}>
              Forgot Password?
            </button>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            <LogIn size={18} />
            <span>{submitting ? 'Signing In...' : 'Login'}</span>
          </button>
        </form>
        <p className="auth-footer-link">
          Don&apos;t have an account? <Link to="/signup">Create an account</Link>
        </p>
      </div>
      {forgotOpen && (
        <div className="modal-backdrop" onClick={() => setForgotOpen(false)} role="dialog" aria-modal="true">
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="modal-icon-badge">
                  <KeyRound size={20} />
                </span>
                <div>
                  <h3>Reset Demo Password</h3>
                  <p className="modal-desc">Update your local demo account password directly.</p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setForgotOpen(false)}
                aria-label="Close modal">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="modal-form">
              {resetError && <div className="form-alert form-alert--error">{resetError}</div>}
              {resetSuccess && <div className="form-alert form-alert--success">{resetSuccess}</div>}
              <div className="form-group">
                <label htmlFor="reset-email">Registered Email</label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"/>
              </div>
              <div className="form-group">
                <label htmlFor="reset-new-password">New Password</label>
                <input
                  id="reset-new-password"
                  type="password"
                  value={resetNewPwd}
                  onChange={(e) => setResetNewPwd(e.target.value)}
                  placeholder="At least 6 characters"/>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setForgotOpen(false)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

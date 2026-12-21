import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, KeyRound, LogIn, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRememberedEmail, setRememberedEmail } from '../utils/storage';
export default function SignIn() {
  const { signIn, signInWithGoogle, sendPasswordResetOtp, resetPasswordDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(() => location.state?.email || getRememberedEmail());
  const [successMsg] = useState(() => location.state?.message || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [resetSending, setResetSending] = useState(false);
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
  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError(err.message || 'Google sign-in failed.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');
    if (!resetEmail.trim()) {
      setResetError('Please enter your registered email.');
      return;
    }
    setResetSending(true);
    try {
      await sendPasswordResetOtp(resetEmail);
      setResetSuccess('Password reset link sent! Check your email inbox (or Spam folder).');
    } catch (err) {
      setResetError(err.message || 'Could not send password reset email.');
    } finally {
      setResetSending(false);
    }
  };
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');
    if (!/^\d{6}$/.test(resetOtp.trim())) {
      setResetError('Please enter the 6-digit verification code sent to your email.');
      return;
    }
    if (resetNewPwd.length < 8) {
      setResetError('New password must be at least 8 characters.');
      return;
    }
    setResetSending(true);
    try {
      await resetPasswordDemo({ email: resetEmail, otp: resetOtp, newPassword: resetNewPwd });
      setResetSuccess('Password updated! You can now sign in with your new password.');
      setEmail(resetEmail.trim());
      setPassword('');
      setResetOtp('');
      setResetNewPwd('');
    } catch (err) {
      setResetError(err.message || 'Could not reset password.');
    } finally {
      setResetSending(false);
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
                setResetOtp('');
                setResetNewPwd('');
                setResetStep(1);
                setResetError('');
                setResetSuccess('');
                setForgotOpen(true);
              }}>
              Forgot Password?
            </button>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting || googleLoading}>
            <LogIn size={18} />
            <span>{submitting ? 'Signing In...' : 'Login'}</span>
          </button>
        </form>
        <div className="auth-divider">
          <span>or</span>
        </div>
        <button
          type="button"
          className="btn-google"
          onClick={handleGoogleSignIn}
          disabled={submitting || googleLoading}
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>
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
                  <h3>Reset Password</h3>
                  <p className="modal-desc">
                    Enter your email address to receive a password reset link.
                  </p>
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
            <form onSubmit={handleSendOtp} className="modal-form">
              {resetError && <div className="form-alert form-alert--error">{resetError}</div>}
              {resetSuccess && <div className="form-alert form-alert--success">{resetSuccess}</div>}
              <div className="form-group">
                <label htmlFor="reset-email">Registered Email</label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setForgotOpen(false)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary" disabled={resetSending}>
                  {resetSending ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

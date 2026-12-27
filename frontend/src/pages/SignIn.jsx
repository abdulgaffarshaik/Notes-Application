import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, KeyRound, LogIn, ShieldCheck, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRememberedEmail, setRememberedEmail } from '../utils/storage';
export default function SignIn() {
  // Sign-in page with email/password, Google login, and password reset
  const { signIn, signInWithGoogle, sendPasswordResetOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialRole = new URLSearchParams(location.search).get('role') === 'admin' ? 'admin' : 'user';
  const [loginRole, setLoginRole] = useState(initialRole);
  const [email, setEmail] = useState(() =>
    initialRole === 'admin' ? '' : location.state?.email || getRememberedEmail()
  );
  const [successMsg] = useState(() => location.state?.message || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  useEffect(() => {
    const queryRole = new URLSearchParams(location.search).get('role');
    if (queryRole === 'admin' || queryRole === 'user') {
      setLoginRole(queryRole);
      setError('');
    }
  }, [location.search]);

  const handleRoleSwitch = (nextRole) => {
    setLoginRole(nextRole);
    setError('');
    if (nextRole === 'admin') {
      setEmail('');
      setPassword('');
    } else {
      setEmail(location.state?.email || getRememberedEmail());
    }
  };

  // Submits login credentials and navigates to dashboard or admin portal
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn({ email, password, rememberMe, loginType: loginRole });
      if (loginRole === 'user') {
        setRememberedEmail(rememberMe ? email.trim() : '');
      }
      navigate(loginRole === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };
  // Triggers Google sign-in and redirects on success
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
  // Sends password reset email via Firebase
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
        <div className="role-switch-tabs" role="tablist" aria-label="Login mode">
          <button
            type="button"
            role="tab"
            aria-selected={loginRole === 'user'}
            className={`role-switch-tab ${loginRole === 'user' ? 'is-active' : ''}`}
            onClick={() => handleRoleSwitch('user')}
          >
            <User size={15} />
            <span>User Login</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={loginRole === 'admin'}
            className={`role-switch-tab ${loginRole === 'admin' ? 'is-active' : ''}`}
            onClick={() => handleRoleSwitch('admin')}
          >
            <ShieldCheck size={15} />
            <span>Admin Login</span>
          </button>
        </div>
        <div className="auth-heading">
          <h2>{loginRole === 'admin' ? 'Admin Portal' : 'Welcome'}</h2>
          <p>
            {loginRole === 'admin'
              ? 'Sign in with administrator credentials to view users & file reports.'
              : 'Sign in to access your personal NoteSpace workspace.'}
          </p>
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
                setResetError('');
                setResetSuccess('');
                setForgotOpen(true);
              }}>
              Forgot Password?
            </button>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting || googleLoading}>
            <LogIn size={18} />
            <span>{submitting ? 'Signing In...' : loginRole === 'admin' ? 'Admin Login' : 'Login'}</span>
          </button>
        </form>
        {loginRole !== 'admin' && (
          <>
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
          </>
        )}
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

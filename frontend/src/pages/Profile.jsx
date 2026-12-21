import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, KeyRound, LogOut, Moon, Save, Sun, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function Profile() { // User profile settings, avatar upload, password management, and theme toggle
  const { user, theme, toggleTheme, updateProfile, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [profileMsg, setProfileMsg] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState(null);
  const initials = (fullName || user?.fullName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  const handleAvatarUpload = (e) => { // Validates and reads uploaded profile image as base64
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setProfileMsg({
        type: 'error',
        text: 'Please choose a PNG, JPG, JPEG, or WebP image.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        setAvatar(compressed);
        setProfileMsg(null);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };
  const handleSaveProfile = (e) => { // Saves updated full name, email, and avatar
    e.preventDefault();
    setProfileMsg(null);
    if (!fullName.trim() || fullName.trim().length < 2) {
      setProfileMsg({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileMsg({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    try {
      updateProfile({ fullName, email, avatar });
      setProfileMsg({ type: 'success', text: 'Profile changes saved!' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message || 'Could not update profile.' });
    }
  };
  const handleChangePassword = async (e) => { // Validates and updates or sets account password
    e.preventDefault();
    setPwdMsg(null);
    const needsCurrentPassword = user?.hasPassword !== false;
    if (needsCurrentPassword && !currentPassword) {
      setPwdMsg({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 8) {
      setPwdMsg({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwdMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwdMsg({ type: 'success', text: 'Password updated successfully!' });
    } catch (err) {
      setPwdMsg({ type: 'error', text: err.message || 'Could not change password.' });
    }
  };
  return (
    <section className="page-section profile-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">Manage your account details, theme, and password.</p>
        </div>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            logout();
            navigate('/signin');
          }}
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
      <div className="profile-grid"> 
        <div className="settings-card">
          <div className="settings-card-header">
            <User size={19} />
            <h2>Personal Information</h2>
          </div>
          <div className="profile-avatar-row">
            <div className="profile-avatar-preview">
              {avatar ? (
                <img src={avatar} alt={fullName} />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="profile-avatar-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={15} />
                <span>Upload Photo</span>
              </button>
              {avatar && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setAvatar('')}
                >
                  <Trash2 size={15} />
                  <span>Remove</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                hidden
              />
              <span className="profile-avatar-hint">PNG, JPG, JPEG, or WebP</span>
            </div>
          </div>
          {profileMsg && (
            <div className={`form-alert form-alert--${profileMsg.type}`}>
              {profileMsg.text}
            </div>
          )}
          <form onSubmit={handleSaveProfile} className="settings-form">
            <div className="form-group">
              <label htmlFor="profile-fullname">Full Name</label>
              <input
                id="profile-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-email">Email Address</label>
              <input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <Save size={16} />
              <span>Save Profile Changes</span>
            </button>
          </form>
        </div>
        {/* Security & Theme Column */}
        <div className="profile-right-col">
          <div className="settings-card">
            <div className="settings-card-header">
              <KeyRound size={19} />
              <h2>{user?.hasPassword === false ? 'Set Account Password' : 'Change Password'}</h2>
            </div>
            {pwdMsg && (
              <div className={`form-alert form-alert--${pwdMsg.type}`}>{pwdMsg.text}</div>
            )}
            <form onSubmit={handleChangePassword} className="settings-form">
              {user?.hasPassword !== false && (
                <div className="form-group">
                  <label htmlFor="current-password">Current Password</label>
                  <input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                  />
                </div>
              )}
              <div className="form-group">
                <label htmlFor="new-password">New Password</label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
              </div>
              <div className="form-group">
                <label htmlFor="confirm-new-password">Confirm New Password</label>
                <input
                  id="confirm-new-password"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>
              <button type="submit" className="btn btn-primary">
                <KeyRound size={16} />
                <span>{user?.hasPassword === false ? 'Set Password' : 'Update Password'}</span>
              </button>
            </form>
          </div>
          <div className="settings-card">
            <div className="settings-card-header">
              {theme === 'dark' ? <Moon size={19} /> : <Sun size={19} />}
              <h2>Appearance</h2>
            </div>
            <div className="theme-toggle-row">
              <div>
                <div className="theme-toggle-title">
                  {theme === 'dark' ? 'Dark Mode Enabled' : 'Light Mode Enabled'}
                </div>
                <div className="theme-toggle-desc">
                  Switch between NoteSpace light and dark visual themes.
                </div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                <span>{theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

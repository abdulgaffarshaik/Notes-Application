import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Moon, Settings, ShieldCheck, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
//user avatar dropdown with quick links to profile and logout
export default function ProfileDropdown() {
  const { user, theme, toggleTheme, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    const onOutside = (e) => { // Closes dropdown when clicking outside
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);
  const initials = (user?.fullName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  const go = (path) => { // Closes dropdown and navigates to target route
    setOpen(false);
    navigate(path);
  };
  return (
    <div className="profile-dropdown-wrap" ref={containerRef}>
      <button
        type="button"
        className="avatar-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="User account menu"
      >
        {user?.avatar ? (
          <img src={user.avatar} alt={user.fullName} className="avatar-img" />
        ) : (
          <span className="avatar-initials">{initials}</span>
        )}
      </button>
      {open && (
        <div className="dropdown-menu dropdown-menu--profile" role="menu">
          <div className="dropdown-user-header">
            <div className="dropdown-user-name">{user?.fullName}</div>
            <div className="dropdown-user-email">{user?.email}</div>
          </div>
          <div className="dropdown-divider" />
          {user?.role === 'admin' && (
            <button type="button" className="dropdown-item" onClick={() => go('/admin')}>
              <ShieldCheck size={16} />
              <span>Admin Portal</span>
            </button>
          )}
          <button type="button" className="dropdown-item" onClick={() => go('/dashboard/profile')}>
            <User size={16} />
            <span>My Profile</span>
          </button>
          <button
            type="button"
            className="dropdown-item"
            onClick={() => go('/dashboard/profile?tab=settings')}>
            <Settings size={16} />
            <span>Settings</span>
          </button>
          <button
            type="button"
            className="dropdown-item"
            onClick={() => go('/dashboard/profile?tab=password')}>
            <KeyRound size={16} />
            <span>Change Password</span>
          </button>
          <button
            type="button"
            className="dropdown-item"
            onClick={() => {
              toggleTheme();
            }}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            <span className="dropdown-pill">{theme === 'dark' ? 'On' : 'Off'}</span>
          </button>
          <div className="dropdown-divider" />
          <button
            type="button"
            className="dropdown-item dropdown-item--danger"
            onClick={() => {
              setOpen(false);
              logout();
              navigate('/signin');
            }}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  );
}

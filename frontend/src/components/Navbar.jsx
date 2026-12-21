import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CalendarClock, Menu } from 'lucide-react';
import logoImg from '../assets/logo.png';
import SearchBar from './SearchBar';
import ProfileDropdown from './ProfileDropdown';
import { useNotes } from '../context/NotesContext';
// Top navigation bar with search bar, profile menu and notification 
export default function Navbar({ onToggleMobileSidebar }) {
  const { searchQuery, setSearchQuery, reminders, stats } = useNotes();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    const onOutside = (e) => { // Closes notifications popover when clicking outside
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);
  const upcomingList = reminders
    .filter((r) => !r.completed)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 5);
  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onToggleMobileSidebar}
          aria-label="Toggle navigation menu">
          <Menu size={20} />
        </button>
        <Link to="/dashboard" className="navbar-brand">
          <img src={logoImg} alt="NoteSpace logo" className="brand-logo-img" />
          <span className="brand-name">NoteSpace</span>
        </Link>
      </div>
      <div className="navbar-center">
        <SearchBar value={searchQuery} onChange={setSearchQuery} />
      </div>
      <div className="navbar-right">
        <div className="notif-wrap" ref={notifRef}>
          <button
            type="button"
            className="icon-btn notif-btn"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Reminders notifications"
            title="Upcoming Reminders">
            <Bell size={20} />
            {stats.upcomingReminders > 0 && (
              <span className="notif-badge">{stats.upcomingReminders}</span>
            )}
          </button>
          {notifOpen && (
            <div className="dropdown-menu dropdown-menu--notif">
              <div className="dropdown-notif-header">
                <span>Upcoming Reminders</span>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/dashboard/reminders');
                  }}>
                  View all
                </button>
              </div>
              <div className="dropdown-divider" />
              {upcomingList.length === 0 ? (
                <div className="dropdown-empty">No reminders</div>
              ) : (
                <div className="dropdown-notif-list">
                  {upcomingList.map((rem) => (
                    <button
                      key={rem.id}
                      type="button"
                      className="dropdown-notif-item"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/dashboard/reminders');
                      }}>
                      <CalendarClock size={16} className="notif-item-icon" />
                      <div className="notif-item-body">
                        <div className="notif-item-title">{rem.title}</div>
                        <div className="notif-item-meta">
                          {rem.date} at {rem.time}
                        </div></div>
                    </button>
                  ))}</div>
              )}</div>
          )}</div>
        <ProfileDropdown />
      </div></header>
  );}

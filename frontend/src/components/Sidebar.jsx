import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Archive,
  Bell,
  BookOpen,
  FilePlus2,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Star,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useNotes } from '../context/NotesContext';

/* left navigation rail with live counts for notes, fav, archive, vault, reminders, and bin*/
export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { stats } = useNotes();
  const navItems = [
    {
      to: '/dashboard',
      end: true,
      label: 'All Notes',
      icon: StickyNote,
      count: stats.activeNotes,
    },
    {
      to: '/dashboard/new',
      label: 'New Note',
      icon: FilePlus2,
    },
    {
      to: '/dashboard/favorites',
      label: 'Favorites',
      icon: Star,
      count: stats.favoriteNotes,
    },
    {
      to: '/dashboard/archived',
      label: 'Archived Notes',
      icon: Archive,
      count: stats.archivedNotes,
    },
    {
      to: '/dashboard/locked',
      label: 'Locked Notes',
      icon: Lock,
      count: stats.lockedNotes,
    },
    {
      to: '/dashboard/reminders',
      label: 'Reminders',
      icon: Bell,
      count: stats.totalReminders,
    },
    {
      to: '/dashboard/bin',
      label: 'Recycle Bin',
      icon: Trash2,
    },
  ];
  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${
          mobileOpen ? 'sidebar--mobile-open' : ''
        }`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="brand-icon-badge" aria-hidden="true">
              <BookOpen size={17} />
            </span>
            {!collapsed && <span className="sidebar-brand-text">NoteSpace</span>}
          </div>
          <button
            type="button"
            className="icon-btn sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <button
            type="button"
            className="icon-btn sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon size={19} className="sidebar-link-icon" />
                {!collapsed && (
                  <>
                    <span className="sidebar-link-label">{item.label}</span>
                    {typeof item.count === 'number' && (
                      <span className="sidebar-link-badge">{item.count}</span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
        {!collapsed && (
          <div className="sidebar-footer">
            <div className="sidebar-storage-note">
              NoteSpace · Cloud Synced
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Archive, Bell, FileText, Layers, Lock } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useNotes } from '../context/NotesContext';
export default function Dashboard() { // Main workspace layout wrapping sidebar, navbar, and page outlet
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { stats } = useNotes();
  const location = useLocation();
  const navigate = useNavigate();
  const isEditorRoute =
    location.pathname.startsWith('/dashboard/new') ||
    location.pathname.startsWith('/dashboard/note/');
  const isProfileRoute = location.pathname.startsWith('/dashboard/profile');
  const statCards = [
    {
      label: 'Total Notes',
      value: stats.totalNotes,
      icon: Layers,
      accent: 'purple',
      to: '/dashboard',
    },
    {
      label: 'Active Notes',
      value: stats.activeNotes,
      icon: FileText,
      accent: 'blue',
      to: '/dashboard',
    },
    {
      label: 'Archived Notes',
      value: stats.archivedNotes,
      icon: Archive,
      accent: 'amber',
      to: '/dashboard/archived',
    },
    {
      label: 'Locked Notes',
      value: stats.lockedNotes,
      icon: Lock,
      accent: 'rose',
      to: '/dashboard/locked',
    },
    {
      label: 'Total Reminders',
      value: stats.totalReminders,
      icon: Bell,
      accent: 'emerald',
      to: '/dashboard/reminders',
    },
  ];
  return (
    <div className={`dashboard-shell ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="dashboard-main-column">
        <Navbar onToggleMobileSidebar={() => setMobileOpen((v) => !v)} />
        <main className="dashboard-content">
          {!isEditorRoute && !isProfileRoute && (
            <section className="stats-grid" aria-label="Dashboard statistics">
              {statCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.label}
                    type="button"
                    className={`stat-card stat-card--${card.accent}`}
                    onClick={() => navigate(card.to)}
                  >
                    <div className="stat-card-icon">
                      <Icon size={20} />
                    </div>
                    <div className="stat-card-info">
                      <span className="stat-card-value">{card.value}</span>
                      <span className="stat-card-label">{card.label}</span>
                    </div>
                  </button>
                );
              })}
            </section>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

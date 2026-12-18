import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Bold,
  Calendar,
  Check,
  Clock,
  Eye,
  FileDown,
  Heading1,
  Italic,
  KeyRound,
  Link2,
  List,
  Lock,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Star,
  StickyNote,
  Trash2,
  Underline,
} from 'lucide-react';
import logoImg from '../assets/logo.png';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing-page">
      {/* Top Navbar */}
      <header className="landing-navbar">
        <div className="landing-container landing-navbar-inner">
          <Link to="/" className="landing-brand">
            <img src={logoImg} alt="NoteSpace" className="landing-brand-logo" />
            <span className="landing-brand-name">NoteSpace</span>
          </Link>

          <nav className="landing-nav-links" aria-label="Landing navigation">
            <a href="#features" className="landing-nav-link">
              Features
            </a>
            <a href="#vault" className="landing-nav-link">
              Vault
            </a>
            <a href="#trash" className="landing-nav-link">
              Trash &amp; Recovery
            </a>
          </nav>

          <div className="landing-nav-actions">
            <Link to="/signin" className="landing-signin-link">
              Sign In
            </Link>
            <Link to="/dashboard" className="landing-btn landing-btn-primary landing-btn-sm">
              <span>Open App</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="landing-hero">
          <div className="landing-container">
            <div className="landing-hero-copy">
              <span className="landing-pill">
                <StickyNote size={14} />
                <span>Calm, structured personal workspace</span>
              </span>
              <h1 className="landing-hero-title">
                A quiet place for your notes, tasks, and private thoughts.
              </h1>
              <p className="landing-hero-subtitle">
                Write things down, lock what&apos;s private, and remember what&apos;s next.
              </p>
              <div className="landing-hero-cta">
                <Link to="/signup" className="landing-btn landing-btn-primary">
                  <span>Create free account</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/signin" className="landing-btn landing-btn-outline">
                  Sign in
                </Link>
              </div>
            </div>

            {/* Workspace Mockup Card */}
            <div className="landing-preview-shell" aria-hidden="true">
              <div className="landing-preview-window">
                {/* Mock Sidebar */}
                <aside className="landing-mock-sidebar">
                  <div className="landing-mock-brand">
                    <img src={logoImg} alt="" className="landing-mock-logo" />
                    <span>NoteSpace</span>
                  </div>
                  <div className="landing-mock-nav">
                    <div className="landing-mock-nav-item active">
                      <StickyNote size={14} />
                      <span>All Notes</span>
                      <span className="landing-mock-count">6</span>
                    </div>
                    <div className="landing-mock-nav-item">
                      <Star size={14} />
                      <span>Favorites</span>
                      <span className="landing-mock-count">2</span>
                    </div>
                    <div className="landing-mock-nav-item">
                      <Lock size={14} />
                      <span>Locked Notes</span>
                      <span className="landing-mock-count">3</span>
                    </div>
                    <div className="landing-mock-nav-item">
                      <Bell size={14} />
                      <span>Reminders</span>
                      <span className="landing-mock-count">4</span>
                    </div>
                    <div className="landing-mock-nav-item">
                      <Trash2 size={14} />
                      <span>Recycle Bin</span>
                    </div>
                  </div>
                </aside>

                {/* Mock Main Area */}
                <div className="landing-mock-main">
                  <div className="landing-mock-topbar">
                    <div className="landing-mock-search">
                      <Search size={14} />
                      <span>Search notes, tags, or tasks...</span>
                    </div>
                    <div className="landing-mock-new-btn">
                      <Plus size={14} />
                      <span>New Note</span>
                    </div>
                  </div>

                  <div className="landing-mock-workspace-grid">
                    {/* Sample Note Cards */}
                    <div className="landing-mock-notes-col">
                      <div className="landing-mock-card landing-mock-card--tinted">
                        <div className="landing-mock-card-meta">
                          <div className="landing-mock-badges">
                            <span className="landing-mock-badge">Work</span>
                            <span className="landing-mock-badge landing-mock-badge--pin">
                              <Pin size={10} />
                              Pinned
                            </span>
                          </div>
                          <Star size={14} className="landing-mock-star active" />
                        </div>
                        <h4>Q3 Product Launch Checklist</h4>
                        <p>
                          Finalize release notes, review onboarding copy, and verify mobile
                          layout spacing before Friday.
                        </p>
                        <div className="landing-mock-card-footer">
                          <span>Updated Today</span>
                        </div>
                      </div>

                      <div className="landing-mock-card">
                        <div className="landing-mock-card-meta">
                          <div className="landing-mock-badges">
                            <span className="landing-mock-badge">Ideas</span>
                          </div>
                          <Star size={14} className="landing-mock-star active" />
                        </div>
                        <h4>Reading Notes &amp; Essays</h4>
                        <p>
                          Keep long-form outlines structured with headings, bullet points, and
                          clean PDF exports.
                        </p>
                        <div className="landing-mock-card-footer">
                          <span>Updated Yesterday</span>
                        </div>
                      </div>
                    </div>

                    {/* Today's Reminders Panel */}
                    <div className="landing-mock-reminders">
                      <div className="landing-mock-reminders-header">
                        <Bell size={14} />
                        <span>Today&apos;s Reminders</span>
                      </div>
                      <div className="landing-mock-reminder-item done">
                        <span className="landing-mock-checkbox checked">
                          <Check size={11} />
                        </span>
                        <div>
                          <div className="landing-mock-rem-title">Morning design sync</div>
                          <div className="landing-mock-rem-time">09:30 AM</div>
                        </div>
                      </div>
                      <div className="landing-mock-reminder-item">
                        <span className="landing-mock-checkbox" />
                        <div>
                          <div className="landing-mock-rem-title">Export sprint summary PDF</div>
                          <div className="landing-mock-rem-time">02:00 PM</div>
                        </div>
                      </div>
                      <div className="landing-mock-reminder-item">
                        <span className="landing-mock-checkbox" />
                        <div>
                          <div className="landing-mock-rem-title">Review private journal</div>
                          <div className="landing-mock-rem-time">07:00 PM</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature 1: Rich-Text Editor & PDF */}
        <section id="features" className="landing-section">
          <div className="landing-container landing-split">
            <div className="landing-split-copy">
              <span className="landing-eyebrow">THE EDITOR</span>
              <h2 className="landing-section-title">Write &amp; format without distractions</h2>
              <p className="landing-section-desc">
                Structure your thoughts with clean headings, checklists, bulleted lists, links, and
                custom note colors. When you are ready to share or archive a copy, export any note
                as a crisp, formatted PDF in one click.
              </p>
              <ul className="landing-feature-points">
                <li>
                  <Check size={16} />
                  <span>Rich formatting toolbar with headings, lists, and links</span>
                </li>
                <li>
                  <Check size={16} />
                  <span>Soft color accents to organize projects at a glance</span>
                </li>
                <li>
                  <Check size={16} />
                  <span>Instant clean PDF export with preserved hierarchy</span>
                </li>
              </ul>
            </div>

            <div className="landing-mockup-card">
              <div className="landing-editor-toolbar">
                <span className="landing-tool-chip">
                  <Heading1 size={14} />
                </span>
                <span className="landing-tool-chip active">
                  <Bold size={14} />
                </span>
                <span className="landing-tool-chip">
                  <Italic size={14} />
                </span>
                <span className="landing-tool-chip">
                  <Underline size={14} />
                </span>
                <span className="landing-tool-divider" />
                <span className="landing-tool-chip">
                  <List size={14} />
                </span>
                <span className="landing-tool-chip">
                  <Link2 size={14} />
                </span>
                <span className="landing-tool-export">
                  <FileDown size={13} />
                  <span>Export PDF</span>
                </span>
              </div>

              <div className="landing-editor-body">
                <h3>Weekly Architecture Review</h3>
                <p>
                  Keep the interface lightweight and predictable. Every note stays readable across
                  desktop and mobile screens.
                </p>
                <div className="landing-editor-list">
                  <div>• Consolidate API error handling across services</div>
                  <div>• Finalize keyboard shortcuts for quick capture</div>
                  <div>• Share updated PDF spec with the team</div>
                </div>
              </div>

              <div className="landing-pdf-chip-row">
                <div className="landing-pdf-preview-pill">
                  <FileDown size={14} />
                  <span>weekly-architecture-review.pdf · Ready</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature 2: Locked Vault */}
        <section id="vault" className="landing-section landing-section-alt">
          <div className="landing-container landing-split landing-split--reverse">
            <div className="landing-split-copy">
              <span className="landing-eyebrow">THE LOCKED VAULT</span>
              <h2 className="landing-section-title">Keep private notes locked</h2>
              <p className="landing-section-desc">
                Protect sensitive drafts, personal journals, and private checklists behind a note
                password. Locked notes hide their contents from previews and search snippets until
                you unlock them.
              </p>
              <ul className="landing-feature-points">
                <li>
                  <Check size={16} />
                  <span>Per-note password protection in your Locked Notes vault</span>
                </li>
                <li>
                  <Check size={16} />
                  <span>Previews automatically concealed across your dashboard</span>
                </li>
              </ul>
            </div>

            <div className="landing-mockup-card landing-vault-stack">
              <div className="landing-vault-list">
                <div className="landing-vault-row">
                  <div className="landing-vault-row-left">
                    <span className="landing-vault-icon">
                      <Lock size={14} />
                    </span>
                    <div>
                      <div className="landing-vault-title">Personal Reflections 2026</div>
                      <div className="landing-vault-sub">Content hidden · Password required</div>
                    </div>
                  </div>
                  <span className="landing-vault-pill">Locked</span>
                </div>
                <div className="landing-vault-row">
                  <div className="landing-vault-row-left">
                    <span className="landing-vault-icon">
                      <Lock size={14} />
                    </span>
                    <div>
                      <div className="landing-vault-title">Tax &amp; Account Checklist</div>
                      <div className="landing-vault-sub">Content hidden · Password required</div>
                    </div>
                  </div>
                  <span className="landing-vault-pill">Locked</span>
                </div>
              </div>

              <div className="landing-unlock-modal">
                <div className="landing-unlock-header">
                  <span className="landing-unlock-badge">
                    <KeyRound size={14} />
                  </span>
                  <div>
                    <div className="landing-unlock-title">Unlock note</div>
                    <div className="landing-unlock-desc">
                      Enter password to view &ldquo;Personal Reflections 2026&rdquo;
                    </div>
                  </div>
                </div>
                <div className="landing-unlock-input">
                  <span>••••••••••</span>
                  <Eye size={14} />
                </div>
                <div className="landing-unlock-actions">
                  <span className="landing-unlock-cancel">Cancel</span>
                  <span className="landing-unlock-confirm">Unlock</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature 3: Reminders & Recycle Bin */}
        <section id="trash" className="landing-section">
          <div className="landing-container landing-split">
            <div className="landing-split-copy">
              <span className="landing-eyebrow">REMINDERS &amp; RECOVERY</span>
              <h2 className="landing-section-title">Reminders &amp; Recycle Bin recovery</h2>
              <p className="landing-section-desc">
                Attach dates and times to action items so nothing slips through the cracks. Deleted
                something by mistake? Every removed note and task rests safely in the Recycle Bin
                until you restore or permanently delete it.
              </p>
              <ul className="landing-feature-points">
                <li>
                  <Check size={16} />
                  <span>Schedule reminders with date, time, and completion state</span>
                </li>
                <li>
                  <Check size={16} />
                  <span>One-click restore from Recycle Bin with no accidental data loss</span>
                </li>
              </ul>
            </div>

            <div className="landing-dual-cards">
              <div className="landing-mockup-card landing-mini-panel">
                <div className="landing-mini-panel-head">
                  <Calendar size={15} />
                  <span>Today&apos;s Reminders</span>
                </div>
                <div className="landing-mini-list">
                  <div className="landing-mini-item">
                    <span className="landing-mock-checkbox checked">
                      <Check size={11} />
                    </span>
                    <div className="landing-mini-item-text">
                      <strong>Send project brief</strong>
                      <span>
                        <Clock size={11} /> 10:00 AM
                      </span>
                    </div>
                  </div>
                  <div className="landing-mini-item">
                    <span className="landing-mock-checkbox" />
                    <div className="landing-mini-item-text">
                      <strong>Renew domain &amp; SSL</strong>
                      <span>
                        <Clock size={11} /> 04:30 PM
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="landing-mockup-card landing-mini-panel">
                <div className="landing-mini-panel-head">
                  <Trash2 size={15} />
                  <span>Recycle Bin</span>
                </div>
                <div className="landing-mini-list">
                  <div className="landing-bin-row">
                    <div>
                      <strong>Old Trip Itinerary</strong>
                      <span>Deleted 2 days ago</span>
                    </div>
                    <span className="landing-restore-pill">
                      <RotateCcw size={12} />
                      Restore
                    </span>
                  </div>
                  <div className="landing-bin-row">
                    <div>
                      <strong>Draft Meeting Notes</strong>
                      <span>Deleted 5 days ago</span>
                    </div>
                    <span className="landing-restore-pill">
                      <RotateCcw size={12} />
                      Restore
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="landing-bottom-cta">
          <div className="landing-container landing-bottom-cta-inner">
            <h2>Give your notes a place of their own.</h2>
            <p>Start writing in seconds with a clean, distraction-free workspace.</p>
            <Link to="/signup" className="landing-btn landing-btn-primary">
              <span>Create free account</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span className="landing-footer-brand">NoteSpace &middot; 2026</span>
          <div className="landing-footer-links">
            <a href="#features">Features</a>
            <a href="#vault">Vault</a>
            <Link to="/signin">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

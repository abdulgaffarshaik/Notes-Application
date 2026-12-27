import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  FileDown,
  FileText,
  Lock,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import './Landing.css';

const SIDE_ITEMS = [
  { id: 'notes', label: 'All Notes', count: 4, icon: BookOpen },
  { id: 'locked', label: 'Locked', count: 2, icon: Lock },
  { id: 'archive', label: 'Archive', icon: Archive },
  { id: 'reminders', label: 'Reminders', icon: Bell },
  { id: 'trash', label: 'Recycle Bin', icon: Trash2 },
];
// Public landing page with interactive workspace preview
export default function Landing() {
  const [activeNav, setActiveNav] = useState('notes');
  const [todos, setTodos] = useState([
    { id: 1, text: 'Send the studio invoice', time: '10:30 AM', done: false },
    { id: 2, text: 'Pick up library holds', time: '5:00 PM', done: false },
    { id: 3, text: 'Water the plants', time: 'Completed', done: true },
  ]);
  const [trashVisible, setTrashVisible] = useState(true);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const loginMenuRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (loginMenuRef.current && !loginMenuRef.current.contains(e.target)) {
        setLoginMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);
// Toggles interactive demo todo checkbox on landing preview
  const toggleTodo = (id) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  return (
    <div className="ns-paper">
      {/* Top Bar */}
      <header className="ns-topbar">
        <div className="ns-wrap ns-topbar-inner">
          <Link to="/" className="ns-logo">
            <span className="ns-logo-mark">
              <BookOpen size={15} />
            </span>
            <span>NoteSpace</span>
          </Link>

          <nav className="ns-nav">
            <a href="#features">Features</a>
            <a href="#vault">Vault</a>
            <a href="#recovery">Trash & Recovery</a>
          </nav>

          <div className="ns-actions">
            <div className="ns-login-dropdown" ref={loginMenuRef}>
              <button
                type="button"
                className="ns-btn-ghost ns-btn-dropdown"
                onClick={() => setLoginMenuOpen((v) => !v)}
                aria-expanded={loginMenuOpen}
              >
                <span>Sign In</span>
                <ChevronDown size={14} />
              </button>
              {loginMenuOpen && (
                <div className="ns-login-menu">
                  <Link
                    to="/signin?role=user"
                    className="ns-login-menu-item"
                    onClick={() => setLoginMenuOpen(false)}
                  >
                    <User size={15} />
                    <span>User Login</span>
                  </Link>
                  <Link
                    to="/signin?role=admin"
                    className="ns-login-menu-item"
                    onClick={() => setLoginMenuOpen(false)}
                  >
                    <ShieldCheck size={15} />
                    <span>Admin Login</span>
                  </Link>
                </div>
              )}
            </div>
            <Link to="/signup" className="ns-btn-primary">
              <span>Open App</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + Browser Window */}
      <section className="ns-hero">
        <div className="ns-wrap">
          <div className="ns-hero-copy">
            <h1>A quiet place for your notes, tasks, and private thoughts.</h1>
            <p>
              Write things down, lock what’s private, and remember what’s next.
            </p>
            <div className="ns-hero-btns">
              <Link to="/signup" className="ns-btn-primary">
                <span>Create free account</span>
                <ArrowRight size={15} />
              </Link>
              <Link to="/signin" className="ns-btn-secondary">
                Sign in
              </Link>
            </div>
          </div>

          <div className="ns-window">
            <div className="ns-window-bar">
              <div className="ns-window-dots">
                <span />
                <span />
                <span />
              </div>
              <span className="ns-window-url">
                <Lock size={11} /> app.notespace
              </span>
              <span />
            </div>

            <div className="ns-window-body">
              <div className="ns-win-side">
                <div className="ns-win-brand">
                  <BookOpen size={14} /> NoteSpace
                </div>
                {SIDE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`ns-win-nav-item ${activeNav === item.id ? 'active' : ''}`}
                      onClick={() => setActiveNav(item.id)}
                    >
                      <span className="ns-win-nav-left">
                        <Icon size={14} />
                        <span>{item.label}</span>
                      </span>
                      {item.count !== undefined && <span>{item.count}</span>}
                    </button>
                  );
                })}
              </div>

              <div className="ns-win-main">
                <div className="ns-win-searchbar">
                  <span className="ns-win-search">
                    <Search size={12} /> Search notes...
                  </span>
                  <Link
                    to="/signup"
                    className="ns-btn-primary"
                    style={{ padding: '6px 11px', fontSize: '0.75rem' }}
                  >
                    <Plus size={13} /> New note
                  </Link>
                </div>

                <div className="ns-win-head">
                  <strong style={{ fontSize: '1.05rem' }}>
                    {SIDE_ITEMS.find((i) => i.id === activeNav)?.label}
                  </strong>
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                    Last edited
                  </span>
                </div>

                <div className="ns-win-notes">
                  <div className="ns-note-box ns-note-box--yellow">
                    <h4>Kitchen table ideas</h4>
                    <p>A few things worth trying before the year wraps up.</p>
                    <small>Edited today</small>
                  </div>
                  <div className="ns-note-box ns-note-box--green">
                    <h4>Weekend in Portland</h4>
                    <p>Book the train, find a good bakery, and leave Sunday open.</p>
                    <small>Edited yesterday</small>
                  </div>
                  <div className="ns-note-box ns-note-box--pink">
                    <h4>December reading list</h4>
                    <p>The Creative Act, The Book of Delights, and more.</p>
                    <small>Dec 14</small>
                  </div>
                  <div className="ns-note-box ns-note-box--lavender">
                    <h4>Studio check-in</h4>
                    <p>Decisions from Thursday and a short list of things to bring.</p>
                    <small>Dec 12</small>
                  </div>
                </div>
              </div>

              <div className="ns-win-todos">
                <div className="ns-win-head">
                  <strong style={{ fontSize: '0.88rem' }}>Reminders</strong>
                  <Calendar size={14} color="#6b7280" />
                </div>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginBottom: 8 }}>
                  Today, Dec 17
                </div>

                {todos.map((todo) => (
                  <div
                    key={todo.id}
                    className={`ns-todo-row ${todo.done ? 'done' : ''}`}
                    onClick={() => toggleTodo(todo.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && toggleTodo(todo.id)}
                  >
                    {todo.done ? (
                      <CheckCircle2 size={15} color="#15803d" style={{ flexShrink: 0, marginTop: 1 }} />
                    ) : (
                      <Circle size={15} color="#d1d5db" style={{ flexShrink: 0, marginTop: 1 }} />
                    )}
                    <div>
                      <div className="ns-todo-title" style={{ fontWeight: 500 }}>
                        {todo.text}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#9ca3af' }}>
                        {todo.time}
                      </div>
                    </div>
                  </div>
                ))}

                <div style={{ fontSize: '0.74rem', color: '#6b7280', marginTop: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Plus size={12} /> Add reminder
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row A: THE EDITOR */}
      <section className="ns-row-section" id="features">
        <div className="ns-wrap ns-row-grid">
          <div className="ns-row-copy">
            <div className="ns-eyebrow">The Editor</div>
            <h2>Write &amp; format without distractions</h2>
            <p>
              Give rough ideas some structure with headings, lists, and links.
              Export a clean PDF when you’re ready to share.
            </p>
          </div>

          <div className="ns-stage">
            <div className="ns-stage-pair">
              <div className="ns-float-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', marginBottom: 8 }}>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <FileText size={13} /> Studio check-in
                  </strong>
                  <span style={{ color: '#9ca3af' }}>Saved</span>
                </div>
                <div className="ns-editor-toolbar">
                  <span>Normal text</span>
                  <span style={{ fontWeight: 700 }}>B &nbsp; I &nbsp; U</span>
                </div>
                <strong style={{ fontSize: '0.98rem', display: 'block', marginBottom: 4 }}>
                  Studio check-in
                </strong>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginBottom: 8 }}>
                  Thursday, December 17
                </div>
                <div style={{ fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                  Next week
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.72rem', color: '#4b5563', lineHeight: 1.5 }}>
                  <li>Bring the paper samples</li>
                  <li>Share the updated layout</li>
                </ul>
              </div>

              <div className="ns-float-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <FileText size={13} /> PDF preview
                </div>
                <div className="ns-pdf-sheet">
                  <div className="ns-pdf-page">
                    <strong>Studio check-in</strong>
                    <div style={{ fontSize: '0.58rem', color: '#9ca3af', margin: '3px 0 6px' }}>
                      December 17, 2026
                    </div>
                    <div>• Bring paper samples</div>
                    <div>• Share updated layout</div>
                  </div>
                </div>
                <span className="ns-mini-btn" style={{ justifyContent: 'center' }}>
                  <FileDown size={12} /> Download PDF
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row B: THE LOCKED VAULT */}
      <section className="ns-row-section" id="vault">
        <div className="ns-wrap ns-row-grid ns-row-grid--flip">
          <div className="ns-stage">
            <div className="ns-vault-stage">
              <div className="ns-vault-back">
                <div style={{ fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <Lock size={13} /> Locked
                </div>
                <div className="ns-vault-item active">
                  <Lock size={12} />
                  <div>
                    <div>Personal journal</div>
                    <small style={{ fontSize: '0.66rem', opacity: 0.8 }}>Edited Dec 18</small>
                  </div>
                </div>
                <div className="ns-vault-item">
                  <Lock size={12} />
                  <div>
                    <div>Home documents</div>
                    <small style={{ fontSize: '0.66rem', color: '#9ca3af' }}>Edited Dec 08</small>
                  </div>
                </div>
                <div className="ns-vault-item">
                  <Lock size={12} />
                  <div>
                    <div>Letters to keep</div>
                    <small style={{ fontSize: '0.66rem', color: '#9ca3af' }}>Edited Nov 27</small>
                  </div>
                </div>
              </div>

              <div className="ns-vault-modal">
                <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 4 }}>
                  Unlock note
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                  Enter your vault password to open this note.
                </div>
                <input
                  type="password"
                  readOnly
                  value="•••••••••"
                  className="ns-vault-input"
                  aria-label="Vault password preview"
                />
                <Link
                  to="/signup"
                  className="ns-btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '7px 12px', fontSize: '0.78rem' }}
                >
                  Unlock note
                </Link>
              </div>
            </div>
          </div>

          <div className="ns-row-copy">
            <div className="ns-eyebrow">The Locked Vault</div>
            <h2>Keep private notes locked</h2>
            <p>
              Keep personal notes behind a password, separate from the notes you
              use every day.
            </p>
          </div>
        </div>
      </section>

      {/* Row C: REMINDERS & RECOVERY */}
      <section className="ns-row-section" id="recovery">
        <div className="ns-wrap ns-row-grid">
          <div className="ns-row-copy">
            <div className="ns-eyebrow">Reminders &amp; Recovery</div>
            <h2>Reminders &amp; Recycle Bin recovery</h2>
            <p>
              Set a time for what needs doing. If you delete a note by mistake,
              you can restore it from the Recycle Bin.
            </p>
          </div>

          <div className="ns-stage">
            <div className="ns-stage-pair" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="ns-float-card">
                <div style={{ fontSize: '0.76rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <Bell size={13} /> Today’s reminders
                </div>
                <div style={{ fontSize: '0.76rem', marginBottom: 10 }}>
                  <div style={{ fontWeight: 600 }}>Pick up library holds</div>
                  <div style={{ fontSize: '0.68rem', color: '#6b7280', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={10} /> Today, 5:00 PM
                  </div>
                </div>
                <div style={{ fontSize: '0.76rem' }}>
                  <div style={{ fontWeight: 600 }}>Book the train</div>
                  <div style={{ fontSize: '0.68rem', color: '#6b7280', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={10} /> Tomorrow, 8:00 AM
                  </div>
                </div>
              </div>

              <div className="ns-float-card">
                <div style={{ fontSize: '0.76rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <Trash2 size={13} /> Recycle Bin
                </div>
                {trashVisible ? (
                  <>
                    <div style={{ fontSize: '0.76rem', fontWeight: 600 }}>Old packing list</div>
                    <div style={{ fontSize: '0.68rem', color: '#9ca3af', marginBottom: 12 }}>
                      Deleted yesterday
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="ns-mini-btn"
                        onClick={() => setTrashVisible(false)}
                      >
                        <RotateCcw size={11} /> Restore
                      </button>
                      <button
                        type="button"
                        className="ns-mini-btn ns-mini-btn--danger"
                        onClick={() => setTrashVisible(false)}
                      >
                        Delete forever
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: '0.74rem', color: '#6b7280' }}>
                    Note updated.{' '}
                    <button
                      type="button"
                      className="ns-mini-btn"
                      onClick={() => setTrashVisible(true)}
                    >
                      Reset preview
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="ns-bottom-cta">
        <div className="ns-wrap ns-cta-row">
          <h3 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '-0.02em' }}>
            Give your notes a place of their own.
          </h3>
          <Link to="/signup" className="ns-btn-primary">
            <span>Create free account</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="ns-footer">
        <div className="ns-wrap ns-footer-row">
          <span>NoteSpace · 2026</span>
          <div style={{ display: 'flex', gap: 18 }}>
            <a href="#features" style={{ color: '#6b7280', textDecoration: 'none' }}>Features</a>
            <a href="#vault" style={{ color: '#6b7280', textDecoration: 'none' }}>Vault</a>
            <Link to="/signin" style={{ color: '#6b7280', textDecoration: 'none' }}>Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

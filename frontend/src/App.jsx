import React, { Suspense, lazy, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotesProvider, useNotes } from './context/NotesContext';

// Lazy-loaded pages and heavy components
const NoteEditor = lazy(() => import('./components/NoteEditor'));
const PasswordModal = lazy(() => import('./components/PasswordModal'));
const SignIn = lazy(() => import('./pages/SignIn'));
const SignUp = lazy(() => import('./pages/SignUp'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AllNotes = lazy(() => import('./pages/AllNotes'));
const Favorites = lazy(() => import('./pages/Favorites'));
const ArchivedNotes = lazy(() => import('./pages/ArchivedNotes'));
const RecycleBin = lazy(() => import('./pages/RecycleBin'));
const LockedNotes = lazy(() => import('./pages/LockedNotes'));
const Reminders = lazy(() => import('./pages/Reminders'));
const Profile = lazy(() => import('./pages/Profile'));

function PageLoader() {
  return (
    <div className="page-loader">
      <div className="loader-spinner" />
      <span>Loading NoteSpace...</span>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/signin" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function NoteDetailEditor() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { notes, verifyNotePassword } = useNotes();
  const [verifiedId, setVerifiedId] = useState(null);

  const note = notes.find((n) => n.id === id);

  if (!note) {
    return (
      <div className="empty-state">
        <h3>Note not found</h3>
        <p>This note may have been permanently deleted or moved.</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/dashboard')}>
          Back to All Notes
        </button>
      </div>
    );
  }

  const isAuthorized =
    !note.isLocked ||
    Boolean(location.state?.unlockedVerified) ||
    verifiedId === note.id;

  if (!isAuthorized) {
    return (
      <PasswordModal
        isOpen
        mode="verify"
        title={`Unlock "${note.title || 'Private Note'}"`}
        description="This note is password protected. Enter its password to view and edit."
        confirmLabel="Open Note"
        onConfirm={async (pwd) => {
          const valid = await verifyNotePassword(note.id, pwd);
          if (!valid) return false;
          setVerifiedId(note.id);
          return true;
        }}
        onClose={() => navigate('/dashboard/locked')}
      />
    );
  }

  return <NoteEditor key={note.id} existingNote={note} />;
}

export default function App() {
  return (
    <AuthProvider>
      <NotesProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route
                path="/signin"
                element={
                  <PublicOnlyRoute>
                    <SignIn />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/signup"
                element={
                  <PublicOnlyRoute>
                    <SignUp />
                  </PublicOnlyRoute>
                }
              />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AllNotes />} />
                <Route path="new" element={<NoteEditor key="new-note" />} />
                <Route path="favorites" element={<Favorites />} />
                <Route path="note/:id" element={<NoteDetailEditor />} />
                <Route path="archived" element={<ArchivedNotes />} />
                <Route path="locked" element={<LockedNotes />} />
                <Route path="bin" element={<RecycleBin />} />
                <Route path="reminders" element={<Reminders />} />
                <Route path="profile" element={<Profile />} />
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </NotesProvider>
    </AuthProvider>
  );
}
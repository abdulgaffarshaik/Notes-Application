import React, { useState } from 'react';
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
import NoteEditor from './components/NoteEditor';
import PasswordModal from './components/PasswordModal';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import AllNotes from './pages/AllNotes';
import Favorites from './pages/Favorites';
import ArchivedNotes from './pages/ArchivedNotes';
import RecycleBin from './pages/RecycleBin';
import LockedNotes from './pages/LockedNotes';
import Reminders from './pages/Reminders';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';

function ProtectedRoute({ children }) { // Redirects unauthenticated users to sign-in
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-loader">
        <div className="loader-spinner" />
        <span>Loading NoteSpace...</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/signin" replace />;
  return children;
}

function PublicOnlyRoute({ children }) { // Redirects logged-in users away from public auth pages
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-loader">
        <div className="loader-spinner" />
        <span>Loading NoteSpace...</span>
      </div>
    );
  }
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return children;
}

function AdminRoute({ children }) { // Restricts admin portal to users with admin role
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-loader">
        <div className="loader-spinner" />
        <span>Loading NoteSpace...</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/signin?role=admin" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}
// Loads an existing note by route id or redirects if missing/locked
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

export default function App() { //Main app routes and Auth and notes context providers
  return (
    <AuthProvider>
      <NotesProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <PublicOnlyRoute>
                  <Landing />
                </PublicOnlyRoute>
              }
            />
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
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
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
              <Route path="note/:id" element={<NoteDetailEditor />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="archived" element={<ArchivedNotes />} />
              <Route path="locked" element={<LockedNotes />} />
              <Route path="bin" element={<RecycleBin />} />
              <Route path="reminders" element={<Reminders />} />
              <Route path="profile" element={<Profile />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </NotesProvider>
    </AuthProvider>
  );
}

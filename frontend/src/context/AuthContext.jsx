import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { getSavedTheme, saveTheme } from '../utils/storage';
import { apiRequest } from '../utils/api';
import { auth, googleProvider } from '../utils/firebase';
const AuthContext = createContext(null);
// Saves JWT token to localStorage or sessionStorage based on rememberMe
function saveToken(token, rememberMe = true) {
  if (rememberMe) {
    localStorage.setItem('notespace_token', token);
    sessionStorage.removeItem('notespace_token');
  } else {
    sessionStorage.setItem('notespace_token', token);
    localStorage.removeItem('notespace_token');
  }
}
// Removes stored JWT token from both storages
function clearToken() {
  localStorage.removeItem('notespace_token');
  sessionStorage.removeItem('notespace_token');
}
// Normalizes backend user fields for consistent frontend use
function normalizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    fullName: u.fullName || u.name || 'User',
    email: u.email,
    avatar: u.avatar || '',
    role: u.role || 'user',
    hasPassword: u.has_password !== undefined ? Boolean(u.has_password) : u.auth_provider !== 'google',
    createdAt: u.createdAt || u.created_at || new Date().toISOString(),
  };
}
export function AuthProvider({ children }) { //manages the user session, login or signup, googleAuth, password reset and theme state
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(() => getSavedTheme());
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);
  useEffect(() => {
    let active = true;
    // Restores logged-in user on app load using saved token
    async function initAuth() {
      const token =
        localStorage.getItem('notespace_token') ||
        sessionStorage.getItem('notespace_token');
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await apiRequest('/auth/me');
        if (active) setUser(normalizeUser(data.user || data));
      } catch {
        clearToken();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, []);
  // Registers a new user and saves session token
  const signUp = async ({ fullName, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: fullName.trim(),
        fullName: fullName.trim(),
        email: cleanEmail,
        password,
      }),
    });
    createUserWithEmailAndPassword(auth, cleanEmail, password).catch(() => {});
    return normalizeUser(data.user);
  };
  // Logs in user with email/password and stores token
  const signIn = async ({ email, password, rememberMe = true, loginType = 'user' }) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: cleanEmail,
          password,
          loginType,
        }),
      });
      saveToken(data.token, rememberMe);
      const sessionUser = normalizeUser(data.user);
      setUser(sessionUser);
      return sessionUser;
    } catch (backendErr) {
      if (loginType === 'admin') {
        throw backendErr;
      }
      try {
        const fbResult = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const idToken = await fbResult.user.getIdToken();
        const data = await apiRequest('/auth/google', {
          method: 'POST',
          body: JSON.stringify({ idToken }),
        });
        saveToken(data.token, rememberMe);
        const sessionUser = normalizeUser(data.user);
        setUser(sessionUser);
        return sessionUser;
      } catch {
        throw backendErr;
      }
    }
  };
  // Authenticates with Firebase Google popup and syncs with backend
  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const idToken = await result.user.getIdToken();
    const data = await apiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    saveToken(data.token, true);
    const sessionUser = normalizeUser(data.user);
    setUser(sessionUser);
    return sessionUser;
  };
  // Sends Firebase password reset email to the given address
  const sendPasswordResetOtp = async (email) => {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  };
  // Placeholder/demo handler for password reset flow
  const resetPasswordDemo = async ({ email, otp, newPassword }) => {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: String(otp || '').trim(),
        newPassword,
      }),
    });
  };
  // Updates user name, email, and avatar on the backend
  const updateProfile = async ({ fullName, email, avatar }) => {
    if (!user) return;
    const data = await apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: fullName.trim(),
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        avatar,
      }),
    });
    setUser(normalizeUser(data.user || { ...user, fullName, email, avatar }));
  };
  // Updates or sets the user's account password
  const changePassword = async ({ currentPassword, newPassword }) => {
    await apiRequest('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setUser((prev) => (prev ? { ...prev, hasPassword: true } : prev));
  };
  // Verifies account password before sensitive actions
  const verifyAccountPassword = async (password) => {
    if (user?.hasPassword === false) {
      return true;
    }
    try {
      const data = await apiRequest('/auth/verify-password', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      return Boolean(data.valid);
    } catch {
      return false;
    }
  };
  // Clears user session and token
  const logout = () => {
    clearToken();
    setUser(null);
  };
  // Switches between light and dark mode
  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        theme,
        loading,
        signUp,
        signIn,
        signInWithGoogle,
        sendPasswordResetOtp,
        resetPasswordDemo,
        updateProfile,
        changePassword,
        verifyAccountPassword,
        logout,
        toggleTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() { // Hook to access auth context inside components
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
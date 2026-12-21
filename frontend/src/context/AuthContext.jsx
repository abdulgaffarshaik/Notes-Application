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
function saveToken(token, rememberMe = true) {
  if (rememberMe) {
    localStorage.setItem('notespace_token', token);
    sessionStorage.removeItem('notespace_token');
  } else {
    sessionStorage.setItem('notespace_token', token);
    localStorage.removeItem('notespace_token');
  }
}
function clearToken() {
  localStorage.removeItem('notespace_token');
  sessionStorage.removeItem('notespace_token');
}
function normalizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    fullName: u.fullName || u.name || 'User',
    email: u.email,
    avatar: u.avatar || '',
    hasPassword: u.has_password !== undefined ? Boolean(u.has_password) : u.auth_provider !== 'google',
    createdAt: u.createdAt || u.created_at || new Date().toISOString(),
  };
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(() => getSavedTheme());
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);
  useEffect(() => {
    let active = true;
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
  const signIn = async ({ email, password, rememberMe = true }) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      });
      saveToken(data.token, rememberMe);
      const sessionUser = normalizeUser(data.user);
      setUser(sessionUser);
      return sessionUser;
    } catch (backendErr) {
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
  const sendPasswordResetOtp = async (email) => {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  };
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
  const changePassword = async ({ currentPassword, newPassword }) => {
    await apiRequest('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setUser((prev) => (prev ? { ...prev, hasPassword: true } : prev));
  };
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
  const logout = () => {
    clearToken();
    setUser(null);
  };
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
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
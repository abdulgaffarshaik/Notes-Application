import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  clearSession,
  createStarterNotes,
  createStarterReminders,
  getSavedTheme,
  getSession,
  getStoredNotes,
  getStoredReminders,
  getUsers,
  hashPassword,
  saveSession,
  saveStoredNotes,
  saveStoredReminders,
  saveTheme,
  saveUsers,
  verifyPasswordHash,
} from '../utils/storage';

const AuthContext = createContext(null);

const DEMO_USER_EMAIL = 'demo@notespace.app';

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
      // Ensure a default demo user exists for quick testing
      const users = getUsers();
      if (!users.some((u) => u.email.toLowerCase() === DEMO_USER_EMAIL)) {
        const demoPasswordHash = await hashPassword('Demo@1234');
        const demoUser = {
          id: 'user_demo_notespace',
          fullName: 'Alex Morgan',
          email: DEMO_USER_EMAIL,
          passwordHash: demoPasswordHash,
          avatar: '',
          createdAt: new Date().toISOString(),
        };
        const nextUsers = [...users, demoUser];
        saveUsers(nextUsers);
        if (getStoredNotes(demoUser.id).length === 0) {
          saveStoredNotes(demoUser.id, createStarterNotes(demoUser.fullName));
        }
        if (getStoredReminders(demoUser.id).length === 0) {
          saveStoredReminders(demoUser.id, createStarterReminders());
        }
      }

      const session = getSession();
      if (session?.id && active) {
        const latestUsers = getUsers();
        const found = latestUsers.find((u) => u.id === session.id);
        if (found) {
          setUser({
            id: found.id,
            fullName: found.fullName,
            email: found.email,
            avatar: found.avatar || '',
            createdAt: found.createdAt,
          });
        } else {
          clearSession();
        }
      }
      if (active) setLoading(false);
    }

    initAuth();
    return () => {
      active = false;
    };
  }, []);

  const signUp = async ({ fullName, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    const users = getUsers();

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const newUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      fullName: cleanName,
      email: cleanEmail,
      passwordHash,
      avatar: '',
      createdAt: new Date().toISOString(),
    };

    saveUsers([...users, newUser]);
    saveStoredNotes(newUser.id, createStarterNotes(cleanName));
    saveStoredReminders(newUser.id, createStarterReminders());

    const sessionUser = {
      id: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      avatar: newUser.avatar,
      createdAt: newUser.createdAt,
    };
    saveSession(sessionUser, true);
    setUser(sessionUser);
    return sessionUser;
  };

  const signIn = async ({ email, password, rememberMe = true }) => {
    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();
    const found = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!found) {
      throw new Error('No account found with this email address.');
    }

    const valid = await verifyPasswordHash(password, found.passwordHash);
    if (!valid) {
      throw new Error('Incorrect password. Please try again.');
    }

    const sessionUser = {
      id: found.id,
      fullName: found.fullName,
      email: found.email,
      avatar: found.avatar || '',
      createdAt: found.createdAt,
    };
    saveSession(sessionUser, rememberMe);
    setUser(sessionUser);
    return sessionUser;
  };

  const resetPasswordDemo = async ({ email, newPassword }) => {
    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();
    const index = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
    if (index === -1) {
      throw new Error('No registered account found for that email.');
    }
    const nextHash = await hashPassword(newPassword);
    users[index] = { ...users[index], passwordHash: nextHash };
    saveUsers(users);
  };

  const updateProfile = ({ fullName, email, avatar }) => {
    if (!user) return;
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    const users = getUsers();

    const duplicate = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.id !== user.id
    );
    if (duplicate) {
      throw new Error('Another account is already using this email address.');
    }

    const updatedUsers = users.map((u) =>
      u.id === user.id
        ? {
            ...u,
            fullName: cleanName,
            email: cleanEmail,
            avatar: avatar !== undefined ? avatar : u.avatar,
          }
        : u
    );
    saveUsers(updatedUsers);

    const nextSession = {
      ...user,
      fullName: cleanName,
      email: cleanEmail,
      avatar: avatar !== undefined ? avatar : user.avatar,
    };
    const isPersistent = Boolean(localStorage.getItem('notespace_session'));
    saveSession(nextSession, isPersistent);
    setUser(nextSession);
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    if (!user) throw new Error('Not signed in.');
    const users = getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx === -1) throw new Error('Account not found.');

    const valid = await verifyPasswordHash(currentPassword, users[idx].passwordHash);
    if (!valid) {
      throw new Error('Current password is incorrect.');
    }

    const nextHash = await hashPassword(newPassword);
    users[idx] = { ...users[idx], passwordHash: nextHash };
    saveUsers(users);
  };

  const verifyAccountPassword = async (password) => {
    if (!user) return false;
    const users = getUsers();
    const found = users.find((u) => u.id === user.id);
    if (!found) return false;
    return verifyPasswordHash(password, found.passwordHash);
  };

  const logout = () => {
    clearSession();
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

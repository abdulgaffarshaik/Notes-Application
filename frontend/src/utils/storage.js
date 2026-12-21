const USERS_KEY = 'notespace_users';
const SESSION_KEY = 'notespace_session';
const THEME_KEY = 'notespace_theme';
const REMEMBER_KEY = 'notespace_remembered_email';
const DB_NAME = 'notespace_media_db';
const DB_VERSION = 1;
const IMAGE_STORE = 'images';

export const NOTE_COLORS = [
  { name: 'White', value: '#FFFFFF' },
  { name: 'Yellow', value: '#FEF7C3' },
  { name: 'Light Blue', value: '#E0F2FE' },
  { name: 'Light Green', value: '#DCFCE7' },
  { name: 'Pink', value: '#FCE7F3' },
  { name: 'Purple', value: '#EDE7F6' },
  { name: 'Gray', value: '#F1F5F9' },
];
export async function hashPassword(password) {
  const normalized = String(password ?? '');
  if (typeof window !== 'undefined' && window.crypto?.subtle) { // hashes password with SHA-256 for local verification 
    const encoder = new TextEncoder();
    const data = encoder.encode(`notespace_salt::${normalized}`);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fallback_${(hash >>> 0).toString(16)}`;
}
export async function verifyPasswordHash(plainPassword, storedHash) {
  const computed = await hashPassword(plainPassword);
  return computed === storedHash;
}
export function getSavedTheme() { // reads saved light/dark prefernces
  return localStorage.getItem(THEME_KEY) || 'light';
}
export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}
export function getUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
export function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Loads current  user session from localstorage
export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function saveSession(userSession, rememberMe = true) {
  const payload = JSON.stringify(userSession);
  if (rememberMe) {
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
}
export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}
export function getRememberedEmail() {
  return localStorage.getItem(REMEMBER_KEY) || '';
}
export function setRememberedEmail(email) {
  if (email) {
    localStorage.setItem(REMEMBER_KEY, email);
  } else {
    localStorage.removeItem(REMEMBER_KEY);
  }
}
function notesKey(userId) {
  return `notespace_notes_${userId}`;
}
function remindersKey(userId) {
  return `notespace_reminders_${userId}`;
}
export function getStoredNotes(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(notesKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
export function saveStoredNotes(userId, notes) {
  if (!userId) return;
  localStorage.setItem(notesKey(userId), JSON.stringify(notes));
}
export function getStoredReminders(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(remindersKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
export function saveStoredReminders(userId, reminders) {
  if (!userId) return;
  localStorage.setItem(remindersKey(userId), JSON.stringify(reminders));
}
export function createStarterNotes(userName) {
  const now = new Date().toISOString();
  return [
    {
      id: `note_${Date.now()}_1`,
      title: `Welcome to NoteSpace, ${userName.split(' ')[0] || 'Friend'}!`,
      content:
        '<p>This is your personal <strong>NoteSpace</strong> workspace. Everything here is saved directly in your browser using <em>LocalStorage</em> and <em>IndexedDB</em>.</p><ul><li><p>Use the rich text toolbar for <strong>bold</strong>, <em>italic</em>, <u>underline</u>, font sizes, colors, lists, and alignment.</p></li><li><p>Upload PNG, JPG, JPEG, or WebP images and resize them directly inside your notes.</p></li><li><p>Export any note to a formatted <strong>PDF</strong>, lock sensitive notes with a password, or set reminders.</p></li></ul>',
      color: '#EDE7F6',
      status: 'active',
      isLocked: false,
      lockPasswordHash: null,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      deletedAt: null,
    },
    {
      id: `note_${Date.now()}_2`,
      title: 'Project Sprint Checklist & Formulas',
      content:
        '<p>Key focus areas for today:</p><ol><li><p>Review UI spacing &amp; typography (Inter &amp; Poppins)</p></li><li><p>Verify mathematical notation support: ∑(xᵢ − μ)² / n, √(a² + b²), π ≈ 3.14159</p></li><li><p>Test Archive, Lock Note, and Recycle Bin workflows</p></li></ol>',
      color: '#E0F2FE',
      status: 'active',
      isLocked: false,
      lockPasswordHash: null,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      deletedAt: null,
    },
  ];
}
export function createStarterReminders() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const dateStr = tomorrow.toISOString().split('T')[0];
  return [
    {
      id: `rem_${Date.now()}_1`,
      title: 'Review weekly project notes',
      date: dateStr,
      time: '10:00',
      noteId: null,
      completed: false,
      createdAt: new Date().toISOString(),
    },
  ];
}
function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IMAGE_STORE)) {
        db.createObjectStore(IMAGE_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
const imageMemoryCache = new Map();
//Convert uploaded images files into a base64 data URL
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
// stores large notes images in IndexedDB
export async function saveImageToIDB(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Unsupported file format. Please upload PNG, JPG, JPEG, or WebP images.');
  }
  const dataUrl = await readFileAsDataURL(file);
  const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const record = {
    id,
    name: file.name,
    type: file.type,
    dataUrl,
    createdAt: new Date().toISOString(),
  };
  imageMemoryCache.set(id, dataUrl);
  try {
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, 'readwrite');
      tx.objectStore(IMAGE_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return { id, src: `idb://${id}`, dataUrl };
  } catch {
    return { id, src: dataUrl, dataUrl };
  }
}
export async function getImageFromIDB(srcOrId) {
  if (!srcOrId) return '';
  if (srcOrId.startsWith('data:') || srcOrId.startsWith('http')) {
    return srcOrId;
  }
  const id = srcOrId.startsWith('idb://') ? srcOrId.slice(6) : srcOrId;
  if (imageMemoryCache.has(id)) {
    return imageMemoryCache.get(id);
  }
  try {
    const db = await openMediaDB();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, 'readonly');
      const req = tx.objectStore(IMAGE_STORE).get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (record?.dataUrl) {
      imageMemoryCache.set(id, record.dataUrl);
      return record.dataUrl;
    }
    return '';
  } catch {
    return '';
  }
}

export async function deleteImageFromIDB(srcOrId) {
  if (!srcOrId || !srcOrId.startsWith('idb://')) return;
  const id = srcOrId.slice(6);
  imageMemoryCache.delete(id);
  try {
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, 'readwrite');
      tx.objectStore(IMAGE_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
  }
}
export function stripHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

// formats timestamp into readable date and time
export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
export function formatDateOnly(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

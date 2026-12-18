import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDcCNIL32xrHhY0Aa4mZto2zjYpdfTcMHM',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'notespace-f019c.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'notespace-f019c',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'notespace-f019c.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '525083106295',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:525083106295:web:3d538a03d50de16dfb2cf2',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

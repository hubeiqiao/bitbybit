import { initializeApp, getApps } from 'firebase/app';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase (client-side only)
const app = typeof window !== 'undefined' && getApps().length === 0 
  ? initializeApp(firebaseConfig) 
  : getApps()[0];

// Lazy initialize Firebase services (client-side only)
export const getFirebaseAuth = () => {
  if (typeof window === 'undefined') return null;
  const { getAuth } = require('firebase/auth');
  return getAuth(app);
};

export const getFirebaseFirestore = () => {
  if (typeof window === 'undefined') return null;
  const { getFirestore } = require('firebase/firestore');
  return getFirestore(app);
};

export const getFirebaseStorage = () => {
  if (typeof window === 'undefined') return null;
  const { getStorage } = require('firebase/storage');
  return getStorage(app);
};

export const getFirebaseFunctions = () => {
  if (typeof window === 'undefined') return null;
  const { getFunctions } = require('firebase/functions');
  return getFunctions(app);
};

export default app;
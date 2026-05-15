// Firebase Configuration
// Replace these with your actual Firebase project credentials from:
// https://console.firebase.google.com → Project Settings → Your Apps

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyBUMkcMvI5jQyOq0OxTgraVESuKN8na0CQ",
  authDomain: "kabhin-mentoriq.firebaseapp.com",
  projectId: "kabhin-mentoriq",
  storageBucket: "kabhin-mentoriq.firebasestorage.app",
  messagingSenderId: "207388731091",
  appId: "1:207388731091:web:971aecf584fd11b9ff5626",
  measurementId: "G-PG9K8VDJ0K"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export default app;

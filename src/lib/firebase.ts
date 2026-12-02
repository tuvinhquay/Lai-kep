import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

/**
 * Firebase is used for Google authentication only.
 * Savings data is stored locally on the user's device.
 * This public client configuration is not a secret.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDfdW7Y9CKHwG6ttFkVWvR12KOUPuYUZUM",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "q-bot-fx-c1d1e.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "q-bot-fx-c1d1e",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "q-bot-fx-c1d1e.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "564346108704",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:564346108704:web:3f49ba1eedc956a6bd7545",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-9LS8E202XB",
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);

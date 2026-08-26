import { initializeApp, getApps, getApp } from "firebase/app";
import { getMessaging, Messaging, isSupported } from "firebase/messaging";
import { env } from "../config/env";

const firebaseConfig = {
  apiKey: env.FIREBASE_API_KEY,
  authDomain: env.FIREBASE_AUTH_DOMAIN,
  projectId: env.FIREBASE_PROJECT_ID,
  storageBucket: env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID,
  appId: env.FIREBASE_APP_ID,
};

export const isFirebaseConfigured = () => {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
};

// Initialize Firebase once
const app = isFirebaseConfigured() 
  ? (!getApps().length ? initializeApp(firebaseConfig) : getApp())
  : null;

let messagingInstance: Messaging | null = null;

// Initialize Messaging conditionally (requires browser support)
if (app) {
  isSupported().then((supported) => {
    if (supported) {
      messagingInstance = getMessaging(app);
    } else {
      console.warn("Firebase Messaging is not supported in this browser.");
    }
  });
}

export { app, messagingInstance };

'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { initializeFirestore, getFirestore, Firestore } from 'firebase/firestore';

/**
 * Initializes Firebase services if not already initialized.
 * Returns the core Firebase service instances.
 */
export function initializeFirebase(): { firebaseApp: FirebaseApp; auth: Auth; firestore: Firestore } {
  let app: FirebaseApp;
  
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }

  const auth = getAuth(app);
  
  // Initialize Firestore with settings to improve connectivity in restricted environments.
  // We use a try-catch because initializeFirestore can only be called once per app.
  let firestore: Firestore;
  try {
    firestore = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch (e) {
    firestore = getFirestore(app);
  }

  return {
    firebaseApp: app,
    auth,
    firestore,
  };
}

'use client';

import React, { useMemo, useEffect, type ReactNode } from 'react';
import { FirebaseProvider } from './provider';
import { initializeFirebase } from './init';
import { initiateAnonymousSignIn } from './non-blocking-login';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

/**
 * A client-side wrapper for the FirebaseProvider.
 * It ensures Firebase is initialized once on the client and handles 
 * automatic anonymous sign-in for prototyping.
 */
export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    // Initialize Firebase SDKs
    return initializeFirebase();
  }, []);

  useEffect(() => {
    // Auto-sign in anonymously if no user session exists
    // This allows database writes to work without a manual login step in the prototype.
    const unsubscribe = firebaseServices.auth.onAuthStateChanged((user) => {
      if (!user) {
        initiateAnonymousSignIn(firebaseServices.auth);
      }
    });
    return () => unsubscribe();
  }, [firebaseServices.auth]);

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
      {children}
    </FirebaseProvider>
  );
}

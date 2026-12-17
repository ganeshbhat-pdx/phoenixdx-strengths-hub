import 'server-only';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

// On Firebase App Hosting, initializeApp() with no arguments picks up the project, the storage bucket
// and the server's own credentials automatically: no keys are stored anywhere.
// Locally it does the same against the Firebase emulators (see README).
function app() {
  return getApps().length ? getApp() : initializeApp();
}

export const adminAuth = () => getAuth(app());
export const firestore = () => getFirestore(app());
export const bucket = () => getStorage(app()).bucket();

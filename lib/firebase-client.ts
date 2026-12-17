'use client';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, inMemoryPersistence, setPersistence, type Auth } from 'firebase/auth';

// The public web config (apiKey, projectId…) is not a secret; App Hosting supplies it at build time.
let auth: Auth | null = null;

export function clientAuth(): Auth {
  if (auth) return auth;
  const config = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG || '{}');
  if (!config.apiKey) throw new Error('Sign-in isn’t configured yet (missing Firebase web app config).');
  const app = getApps().length ? getApp() : initializeApp(config);
  auth = getAuth(app);
  // The server keeps the session in an httpOnly cookie, so the browser needn't remember the Firebase sign-in.
  void setPersistence(auth, inMemoryPersistence);
  const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST;
  if (emulator) connectAuthEmulator(auth, `http://${emulator}`, { disableWarnings: true });
  return auth;
}

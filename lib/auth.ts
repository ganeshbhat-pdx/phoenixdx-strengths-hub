import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminEmails, getUserById } from './db';
import { adminAuth } from './firebase-admin';
import { SESSION_COOKIE, SESSION_DAYS } from './session-cookie';

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  /** Can add, edit and remove anyone's card, and choose other admins. */
  isAdmin: boolean;
}

/** Comma-separated list of email domains allowed to use the hub. */
export function allowedDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS ?? 'phoenix-dx.com')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function emailAllowed(email: string): boolean {
  const domains = allowedDomains();
  return !domains.length || domains.includes(email.toLowerCase().split('@')[1] ?? '');
}

/** Admins named in the site's private settings. They can't be removed from inside the hub, so there is always one. */
export function fixedAdmins(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const cookie = jar.get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  try {
    const claims = await adminAuth().verifySessionCookie(cookie);
    const user = await getUserById(claims.uid);
    if (!user) return null;
    return { id: user.id, email: user.email, name: user.name, isAdmin: fixedAdmins().includes(user.email) || (await adminEmails()).includes(user.email) };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

/** Swaps a fresh Firebase ID token for a long-lived, httpOnly session cookie. */
export async function startSession(idToken: string): Promise<void> {
  const expiresIn = SESSION_DAYS * 24 * 60 * 60 * 1000;
  const cookie = await adminAuth().createSessionCookie(idToken, { expiresIn });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, cookie, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1',
    path: '/',
    maxAge: expiresIn / 1000,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const cookie = jar.get(SESSION_COOKIE)?.value;
  jar.delete(SESSION_COOKIE);
  if (cookie) {
    // Sign out everywhere this session was used.
    await adminAuth()
      .verifySessionCookie(cookie)
      .then((c) => adminAuth().revokeRefreshTokens(c.uid))
      .catch(() => {});
  }
}

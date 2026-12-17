import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getUserById, type UserRow } from './db';
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from './session';

export interface CurrentUser {
  id: number;
  email: string;
  name: string;
  isAdmin: boolean;
}

/** Comma-separated list of email domains allowed to create accounts. */
export function allowedDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS ?? 'phoenix-dx.com')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  const admins = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase());
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const claims = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  const user = await getUserById(claims.uid);
  if (!user) return null;
  return { id: user.id, email: user.email, name: user.name, isAdmin: !!user.is_admin || isAdminEmail(user.email) };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

export async function startSession(user: UserRow): Promise<void> {
  const token = await signSession({ uid: user.id, name: user.name, admin: !!user.is_admin });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

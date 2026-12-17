import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db, getUserByEmail, type UserRow } from '@/lib/db';
import { allowedDomains, isAdminEmail, startSession } from '@/lib/auth';
import { bad, rateLimited } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; email?: string; password?: string };
  const name = String(body.name ?? '').trim().replace(/\s+/g, ' ');
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  if (rateLimited(`register:${req.headers.get('x-forwarded-for') ?? 'local'}`, 20)) {
    return bad('Too many attempts. Please wait a few minutes and try again.', 429);
  }
  if (name.length < 2 || name.length > 80) return bad('Enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('Enter a valid work email address.');
  const domains = allowedDomains();
  if (domains.length && !domains.includes(email.split('@')[1])) {
    return bad(`Use your work email (${domains.map((d) => '@' + d).join(' or ')}).`);
  }
  if (password.length < 10) return bad('Choose a password with at least 10 characters.');
  if (getUserByEmail(email)) return bad('An account with that email already exists. Try signing in.', 409);

  const conn = db();
  // The very first account becomes an admin so someone can look after the directory.
  const first = (conn.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n === 0;
  const hash = await bcrypt.hash(password, 11);
  const info = conn
    .prepare('INSERT INTO users (email, name, password_hash, is_admin) VALUES (?, ?, ?, ?)')
    .run(email, name, hash, first || isAdminEmail(email) ? 1 : 0);
  const user = conn.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid) as UserRow;
  await startSession(user);
  return NextResponse.json({ ok: true });
}

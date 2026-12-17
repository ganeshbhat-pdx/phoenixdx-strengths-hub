import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql, getUserByEmail, type UserRow } from '@/lib/db';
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
  if (await getUserByEmail(email)) return bad('An account with that email already exists. Try signing in.', 409);

  const db = await sql();
  const hash = await bcrypt.hash(password, 11);
  // The very first account becomes an admin so someone can look after the directory.
  const [user] = await db<UserRow[]>`
    INSERT INTO users (email, name, password_hash, is_admin)
    VALUES (${email}, ${name}, ${hash}, ${isAdminEmail(email)} OR NOT EXISTS (SELECT 1 FROM users))
    ON CONFLICT (email) DO NOTHING
    RETURNING *`;
  if (!user) return bad('An account with that email already exists. Try signing in.', 409);
  await startSession(user);
  return NextResponse.json({ ok: true });
}

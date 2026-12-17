import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUserByEmail } from '@/lib/db';
import { startSession } from '@/lib/auth';
import { bad, rateLimited } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  if (!email || !password) return bad('Enter your work email and password.');
  if (rateLimited(`login:${email}`)) return bad('Too many attempts. Please wait a few minutes and try again.', 429);
  const user = await getUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return bad('That email and password don’t match an account.', 401);
  }
  await startSession(user);
  return NextResponse.json({ ok: true });
}

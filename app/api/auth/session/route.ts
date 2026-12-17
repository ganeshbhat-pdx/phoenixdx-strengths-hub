import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { emailAllowed, isAdminEmail, startSession, allowedDomains } from '@/lib/auth';
import { upsertUser } from '@/lib/db';
import { bad, rateLimited } from '@/lib/http';

export const runtime = 'nodejs';

/** Called by the sign-in page with a Firebase ID token; sets the session cookie. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { idToken?: string; name?: string };
  if (!body.idToken) return bad('Missing sign-in token.');
  if (rateLimited(`session:${req.headers.get('x-forwarded-for') ?? 'local'}`, 30)) {
    return bad('Too many attempts. Please wait a few minutes and try again.', 429);
  }
  let token;
  try {
    token = await adminAuth().verifyIdToken(body.idToken);
  } catch {
    return bad('Your sign-in has expired. Please try again.', 401);
  }
  const email = (token.email ?? '').toLowerCase();
  if (!email || !emailAllowed(email)) {
    return bad(`Use your work email (${allowedDomains().map((d) => '@' + d).join(' or ')}).`, 403);
  }
  if (!token.email_verified) return bad('Please confirm your email first. Check your inbox for the link.', 403);
  // Only accept a token from a sign-in that just happened.
  if (Date.now() / 1000 - (token.auth_time ?? 0) > 5 * 60) return bad('Please sign in again.', 401);

  const name = String(token.name ?? body.name ?? email.split('@')[0]).trim().slice(0, 80) || email;
  await upsertUser(token.uid, email, name, isAdminEmail(email));
  await startSession(body.idToken);
  return NextResponse.json({ ok: true });
}

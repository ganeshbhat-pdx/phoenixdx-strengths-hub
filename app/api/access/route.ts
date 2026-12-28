import { NextResponse } from 'next/server';
import { emailAllowed, fixedAdmins, getCurrentUser } from '@/lib/auth';
import { changeAdmin } from '@/lib/db';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

async function read(req: Request) {
  const user = await getCurrentUser();
  if (!user) return { error: bad('Please sign in.', 401) };
  if (!user.isAdmin) return { error: bad('Only admins can do that.', 403) };
  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = String(body.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !emailAllowed(email)) return { error: bad('Enter a work email address.') };
  return { user, email };
}

export async function POST(req: Request) {
  const { user, email, error } = await read(req);
  if (error) return error;
  if (!(await changeAdmin(user!.email, email!, true, fixedAdmins()))) return bad('Only admins can do that.', 403);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { user, email, error } = await read(req);
  if (error) return error;
  if (email === user!.email) return bad('You can’t remove yourself. Ask another admin.');
  if (!(await changeAdmin(user!.email, email!, false, fixedAdmins()))) return bad('That admin can’t be removed here.', 403);
  return NextResponse.json({ ok: true });
}

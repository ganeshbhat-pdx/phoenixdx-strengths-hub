import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { claim } from '@/lib/db';
import { couldBe } from '@/lib/cards';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

/** "This is my card": for cards made without an email. The signed-in address has to fit the name on the card. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return bad('Please sign in.', 401);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return bad('Card not found.', 404);
  const ok = await claim(id, user, (e) => !e.email && couldBe(e.name, user.email));
  return ok ? NextResponse.json({ id }) : bad('That card couldn’t be linked to you. Ask an admin to add your email to it.', 403);
}

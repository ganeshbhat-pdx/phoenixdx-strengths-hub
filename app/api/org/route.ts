import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { emailTaken, updateEmployee } from '@/lib/db';
import { listPeople } from '@/lib/people';
import { readStaffList } from '@/lib/folder';
import { orgChanges } from '@/lib/org';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

/** Applies an org chart file (CSV text) to the cards it matches. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return bad('Please sign in.', 401);
  if (!user.isAdmin) return bad('Only people with HR access can do that.', 403);
  const { csv } = (await req.json().catch(() => ({}))) as { csv?: string };
  if (typeof csv !== 'string' || csv.length > 2_000_000) return bad('Choose an org chart saved as CSV.');
  const people = await listPeople();
  const { changes } = orgChanges(readStaffList(csv), people);
  const short = (s: string) => s.trim().slice(0, 120);
  for (const c of changes) {
    const had = people.find((p) => p.id === c.id)!.email;
    const email = had || (c.email && !(await emailTaken(c.email)) ? c.email : '');
    await updateEmployee(c.id, { email: short(email), role: short(c.role), team: short(c.team), chapter: short(c.chapter), manager: short(c.manager) });
  }
  return NextResponse.json({ changed: changes.length });
}

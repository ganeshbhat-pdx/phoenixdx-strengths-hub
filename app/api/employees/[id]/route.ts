import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { deleteEmployee, emailTaken, getEmployee, updateEmployee } from '@/lib/db';
import { readEmployeeForm } from '@/lib/employees';
import { deleteFile, putPhoto, putReport } from '@/lib/storage';
import { applyResult } from '@/lib/cards';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

async function load(params: Promise<{ id: string }>) {
  const user = await getCurrentUser();
  if (!user) return { error: bad('Please sign in.', 401) };
  const row = await getEmployee(Number((await params).id));
  if (!row) return { error: bad('Profile not found.', 404) };
  if (row.userId !== user.id && !user.isAdmin) return { error: bad('You can only change your own profile.', 403) };
  return { row, user };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { row, user, error } = await load(params);
  if (error) return error;
  const own = row!.userId === user!.id;
  const input = await readEmployeeForm(await req.formData(), false, !own);
  if (typeof input === 'string') return bad(input);
  // Only an admin can change the email on a card, because the email decides whose card it is.
  const email = user!.isAdmin ? input.email : row!.email || user!.email;
  if (email && email !== row!.email && (await emailTaken(email, row!.id))) return bad('Someone in the hub already has that email.', 409);
  // New results become current and the earlier ones are kept, with their report, in the card's log.
  const before = { testDate: row!.testDate, ranking: row!.ranking, reportFile: row!.reportFile };
  const changed = !!input.report || (!!input.ranking && input.ranking.join() !== row!.ranking.join());
  const next = { testDate: input.testDate, ranking: input.ranking ?? row!.ranking, reportFile: input.report ? await putReport(input.report) : null };
  const { now, log } = changed ? applyResult(before, row!.history, next) : { now: { ...before, testDate: input.testDate }, log: row!.history };
  if (now === next && !input.report && !log.includes(before)) now.reportFile = before.reportFile;
  let photoFile = row!.photoFile;
  if (input.photo !== undefined) {
    const old = photoFile;
    photoFile = input.photo ? await putPhoto(input.photo) : null;
    await deleteFile(old);
  }
  await updateEmployee(row!.id, {
    name: input.name,
    email,
    role: input.role,
    team: input.team,
    ...now,
    history: log,
    photoFile,
    ...(user!.isAdmin && input.chapter !== undefined ? { chapter: input.chapter } : {}),
    ...(user!.isAdmin && input.manager !== undefined ? { manager: input.manager } : {}),
  });
  // Tidy up reports that were replaced rather than logged.
  const kept = new Set([now, ...log].map((r) => r.reportFile));
  await Promise.all([before, ...row!.history].filter((r) => !kept.has(r.reportFile)).map((r) => deleteFile(r.reportFile)));
  return NextResponse.json({ id: row!.id });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { row, error } = await load(params);
  if (error) return error;
  await deleteEmployee(row!.id);
  await Promise.all([deleteFile(row!.reportFile), deleteFile(row!.photoFile), ...row!.history.map((r) => deleteFile(r.reportFile))]);
  return NextResponse.json({ ok: true });
}

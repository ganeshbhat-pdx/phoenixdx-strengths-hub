import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { deleteEmployee, getEmployee, updateEmployee } from '@/lib/db';
import { readEmployeeForm } from '@/lib/employees';
import { deleteReport, putReport } from '@/lib/storage';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

async function load(params: Promise<{ id: string }>) {
  const user = await getCurrentUser();
  if (!user) return { error: bad('Please sign in.', 401) };
  const row = await getEmployee(Number((await params).id));
  if (!row) return { error: bad('Profile not found.', 404) };
  if (row.userId !== user.id && !user.isAdmin) return { error: bad('You can only change your own profile.', 403) };
  return { row };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { row, error } = await load(params);
  if (error) return error;
  const input = await readEmployeeForm(await req.formData(), false);
  if (typeof input === 'string') return bad(input);
  let reportFile = row!.reportFile;
  if (input.report) {
    const old = reportFile;
    reportFile = await putReport(input.report);
    await deleteReport(old);
  }
  await updateEmployee(row!.id, {
    name: input.name,
    email: input.email,
    role: input.role,
    team: input.team,
    testDate: input.testDate,
    ranking: input.ranking ?? row!.ranking,
    reportFile,
  });
  return NextResponse.json({ id: row!.id });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { row, error } = await load(params);
  if (error) return error;
  await deleteEmployee(row!.id);
  await deleteReport(row!.reportFile);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { sql, getEmployee } from '@/lib/db';
import { readEmployeeForm } from '@/lib/employees';
import { deleteReport, putReport } from '@/lib/storage';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

async function load(params: Promise<{ id: string }>) {
  const user = await getCurrentUser();
  if (!user) return { error: bad('Please sign in.', 401) };
  const row = await getEmployee(Number((await params).id));
  if (!row) return { error: bad('Profile not found.', 404) };
  if (row.user_id !== user.id && !user.isAdmin) return { error: bad('You can only change your own profile.', 403) };
  return { row };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { row, error } = await load(params);
  if (error) return error;
  const input = await readEmployeeForm(await req.formData(), false);
  if (typeof input === 'string') return bad(input);
  let reportFile = row!.report_file;
  if (input.report) {
    const old = reportFile;
    reportFile = await putReport(input.report);
    await deleteReport(old);
  }
  const db = await sql();
  await db`
    UPDATE employees SET name = ${input.name}, email = ${input.email}, role = ${input.role}, team = ${input.team},
      test_date = ${input.testDate}, ranking = ${db.json(input.ranking ?? row!.ranking)}, report_file = ${reportFile},
      updated_at = now()
    WHERE id = ${row!.id}`;
  return NextResponse.json({ id: row!.id });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { row, error } = await load(params);
  if (error) return error;
  const db = await sql();
  await db`DELETE FROM employees WHERE id = ${row!.id}`;
  await deleteReport(row!.report_file);
  return NextResponse.json({ ok: true });
}

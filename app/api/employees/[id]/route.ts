import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db, getEmployee } from '@/lib/db';
import { readEmployeeForm, removeReport, saveReport } from '@/lib/employees';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

async function load(params: Promise<{ id: string }>) {
  const user = await getCurrentUser();
  if (!user) return { error: bad('Please sign in.', 401) };
  const row = getEmployee(Number((await params).id));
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
    removeReport(reportFile);
    reportFile = saveReport(input.report);
  }
  db()
    .prepare(
      `UPDATE employees SET name = ?, email = ?, role = ?, team = ?, test_date = ?, ranking = ?, report_file = ?,
       updated_at = datetime('now') WHERE id = ?`,
    )
    .run(
      input.name,
      input.email,
      input.role,
      input.team,
      input.testDate,
      input.ranking ? JSON.stringify(input.ranking) : row!.ranking,
      reportFile,
      row!.id,
    );
  return NextResponse.json({ id: row!.id });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { row, error } = await load(params);
  if (error) return error;
  removeReport(row!.report_file);
  db().prepare('DELETE FROM employees WHERE id = ?').run(row!.id);
  return NextResponse.json({ ok: true });
}

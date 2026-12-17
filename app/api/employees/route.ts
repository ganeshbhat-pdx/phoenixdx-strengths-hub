import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db, getEmployeeForUser } from '@/lib/db';
import { readEmployeeForm, saveReport } from '@/lib/employees';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return bad('Please sign in.', 401);
  const form = await req.formData();
  // Admins (for example HR) can add a profile for someone else; everyone else adds their own.
  const onBehalf = user.isAdmin && form.get('onBehalf') === '1';
  if (!onBehalf && getEmployeeForUser(user.id)) return bad('You already have a profile. Edit it instead.', 409);

  const input = await readEmployeeForm(form, true);
  if (typeof input === 'string') return bad(input);
  const reportFile = input.report ? saveReport(input.report) : null;
  const info = db()
    .prepare(
      `INSERT INTO employees (user_id, name, email, role, team, test_date, ranking, report_file)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      onBehalf ? null : user.id,
      input.name,
      input.email || (onBehalf ? '' : user.email),
      input.role,
      input.team,
      input.testDate,
      JSON.stringify(input.ranking),
      reportFile,
    );
  return NextResponse.json({ id: Number(info.lastInsertRowid) });
}

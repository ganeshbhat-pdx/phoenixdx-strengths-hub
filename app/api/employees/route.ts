import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { sql, getEmployeeForUser } from '@/lib/db';
import { readEmployeeForm } from '@/lib/employees';
import { putReport } from '@/lib/storage';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return bad('Please sign in.', 401);
  const form = await req.formData();
  // Admins (for example HR) can add a profile for someone else; everyone else adds their own.
  const onBehalf = user.isAdmin && form.get('onBehalf') === '1';
  if (!onBehalf && (await getEmployeeForUser(user.id))) return bad('You already have a profile. Edit it instead.', 409);

  const input = await readEmployeeForm(form, true);
  if (typeof input === 'string') return bad(input);
  const reportFile = input.report ? await putReport(input.report) : null;
  const db = await sql();
  const [row] = await db<{ id: number }[]>`
    INSERT INTO employees (user_id, name, email, role, team, test_date, ranking, report_file)
    VALUES (${onBehalf ? null : user.id}, ${input.name}, ${input.email || (onBehalf ? '' : user.email)}, ${input.role},
            ${input.team}, ${input.testDate}, ${db.json(input.ranking!)}, ${reportFile})
    ON CONFLICT (user_id) DO NOTHING
    RETURNING id`;
  if (!row) return bad('You already have a profile. Edit it instead.', 409);
  return NextResponse.json({ id: row.id });
}

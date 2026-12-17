import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createEmployee, getEmployeeForUser } from '@/lib/db';
import { readEmployeeForm } from '@/lib/employees';
import { deleteReport, putReport } from '@/lib/storage';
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
  const id = await createEmployee({
    userId: onBehalf ? null : user.id,
    name: input.name,
    email: input.email || (onBehalf ? '' : user.email),
    role: input.role,
    team: input.team,
    testDate: input.testDate,
    ranking: input.ranking!,
    reportFile,
  });
  if (id === null) {
    await deleteReport(reportFile);
    return bad('You already have a profile. Edit it instead.', 409);
  }
  return NextResponse.json({ id });
}

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createEmployee, emailTaken, getEmployeeForUser } from '@/lib/db';
import { readEmployeeForm } from '@/lib/employees';
import { deleteFile, putPhoto, putReport } from '@/lib/storage';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return bad('Please sign in.', 401);
  const form = await req.formData();
  // People with HR access can add a profile for someone else; everyone else adds their own.
  const onBehalf = user.isAdmin && form.get('onBehalf') === '1';
  if (!onBehalf && (await getEmployeeForUser(user))) return bad('You already have a profile. Edit it instead.', 409);

  const input = await readEmployeeForm(form, true, onBehalf);
  if (typeof input === 'string') return bad(input);
  if (onBehalf && input.email && (await emailTaken(input.email))) return bad('Someone in the hub already has that email.', 409);
  const reportFile = input.report ? await putReport(input.report) : null;
  const photoFile = input.photo ? await putPhoto(input.photo) : null;
  const id = await createEmployee({
    userId: onBehalf ? null : user.id,
    name: input.name,
    email: onBehalf ? input.email : user.email, // your own card always carries the address you signed in with
    role: input.role,
    team: input.team,
    testDate: input.testDate,
    ranking: input.ranking!,
    reportFile,
    photoFile,
    chapter: (user.isAdmin && input.chapter) || '',
    manager: (user.isAdmin && input.manager) || '',
    history: [],
  });
  if (id === null) {
    await Promise.all([deleteFile(reportFile), deleteFile(photoFile)]);
    return bad('You already have a profile. Edit it instead.', 409);
  }
  return NextResponse.json({ id });
}

import { redirect } from 'next/navigation';
import { isAdminEmail, requireUser } from '@/lib/auth';
import { hrAccounts, hrEmails } from '@/lib/db';
import { listPeople } from '@/lib/people';
import HrView from './HrView';

export default async function HrPage() {
  const user = await requireUser();
  if (!user.isAdmin) redirect('/');
  const [people, accounts, emails] = await Promise.all([listPeople(), hrAccounts(), hrEmails()]);
  const fromSettings = (process.env.ADMIN_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(isAdminEmail);
  const all = [...new Set([user.email, ...accounts.map((a) => a.email), ...emails, ...fromSettings])];
  const hr = all.map((email) => ({ email, name: accounts.find((a) => a.email === email)?.name ?? people.find((p) => p.email === email)?.name ?? '', fixed: email === user.email || fromSettings.includes(email) }));
  return <HrView people={people} hr={hr} me={user.email} />;
}

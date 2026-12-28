import { redirect } from 'next/navigation';
import { fixedAdmins, requireUser } from '@/lib/auth';
import { adminEmails } from '@/lib/db';
import { listPeople } from '@/lib/people';
import AdminView from './AdminView';

export default async function AdminPage() {
  const user = await requireUser();
  if (!user.isAdmin) redirect('/');
  const [people, emails] = await Promise.all([listPeople(), adminEmails()]);
  const fixed = fixedAdmins();
  const admins = [...new Set([user.email, ...fixed, ...emails])].map((email) => ({
    email,
    name: people.find((p) => p.email === email)?.name ?? (email === user.email ? user.name : ''),
    fixed: fixed.includes(email),
  }));
  return <AdminView people={people} admins={admins} me={user.email} />;
}

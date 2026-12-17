import { requireUser } from '@/lib/auth';
import { getEmployeeForUser } from '@/lib/db';
import { listPeople } from '@/lib/people';
import DirectoryView from './DirectoryView';

export default async function DirectoryPage() {
  const user = await requireUser();
  const people = (await listPeople());
  const mine = await getEmployeeForUser(user.id);
  return <DirectoryView people={people} myId={mine?.id ?? null} isAdmin={user.isAdmin} />;
}

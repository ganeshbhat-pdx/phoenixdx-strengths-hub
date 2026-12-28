import { requireUser } from '@/lib/auth';
import { getEmployeeForUser } from '@/lib/db';
import { listPeople } from '@/lib/people';
import HomeView from './HomeView';

export default async function Home() {
  const user = await requireUser();
  const [people, mine] = await Promise.all([listPeople(), getEmployeeForUser(user)]);
  return <HomeView userName={user.name} email={user.email} people={people} myId={mine?.id ?? null} />;
}

import { requireUser } from '@/lib/auth';
import { getEmployeeForUser } from '@/lib/db';
import { listPeople } from '@/lib/people';
import MatchView from './MatchView';

export default async function MatchPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const user = await requireUser();
  const mine = await getEmployeeForUser(user.id);
  const people = (await listPeople());
  const requested = Number((await searchParams).for);
  const startId = people.some((p) => p.id === requested) ? requested : (mine?.id ?? null);
  return <MatchView people={people} myId={mine?.id ?? null} startId={startId} />;
}

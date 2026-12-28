import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getEmployeeForUser } from '@/lib/db';
import { listPeople } from '@/lib/people';
import { NewProfile } from '@/components/ProfilePages';

export default async function NewProfilePage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const user = await requireUser();
  const { for: forWho } = await searchParams;
  const mine = await getEmployeeForUser(user.id);
  const onBehalf = user.isAdmin && (forWho === 'other' || !!mine);
  if (mine && !onBehalf) redirect(`/people/${mine.id}/edit`);
  return <NewProfile people={await listPeople()} user={{ name: user.name, email: user.email }} onBehalf={onBehalf} />;
}

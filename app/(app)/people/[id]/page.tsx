import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getEmployee } from '@/lib/db';
import { listPeople } from '@/lib/people';
import PersonView from './PersonView';

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const row = await getEmployee(Number((await params).id));
  if (!row) notFound();
  const people = await listPeople();
  const p = people.find((x) => x.id === row.id)!;
  const mine = row.userId === user.id;
  const canEdit = mine || user.isAdmin;
  return <PersonView p={p} people={people} canEdit={canEdit} mine={mine} history={canEdit ? row.history.map(({ testDate, ranking }) => ({ testDate, ranking })) : []} />;
}

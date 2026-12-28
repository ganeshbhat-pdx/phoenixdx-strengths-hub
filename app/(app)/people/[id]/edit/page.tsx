import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getEmployee } from '@/lib/db';
import { listPeople } from '@/lib/people';
import { EditProfile } from '@/components/ProfilePages';

export default async function EditProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const row = await getEmployee(Number((await params).id));
  if (!row) notFound();
  if (row.userId !== user.id && !user.isAdmin) redirect(`/people/${row.id}`);
  const people = await listPeople();
  return <EditProfile person={people.find((p) => p.id === row.id)!} people={people} mine={row.userId === user.id} isAdmin={user.isAdmin} />;
}

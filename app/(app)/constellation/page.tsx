import { requireUser } from '@/lib/auth';
import { getEmployeeForUser } from '@/lib/db';
import { listPeople } from '@/lib/people';
import Constellation from './Constellation';

export default async function ConstellationPage() {
  const user = await requireUser();
  const mine = await getEmployeeForUser(user.id);
  return <Constellation people={(await listPeople())} myId={mine?.id ?? null} />;
}

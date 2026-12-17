import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getEmployee, toEmployee } from '@/lib/db';
import { listPeople } from '@/lib/people';
import ProfileForm from '@/components/ProfileForm';

export default async function EditProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const row = await getEmployee(Number((await params).id));
  if (!row) notFound();
  if (row.user_id !== user.id && !user.isAdmin) redirect(`/people/${row.id}`);
  const e = toEmployee(row);
  const people = (await listPeople());
  const teams = [...new Set(people.map((p) => p.team).filter(Boolean))].sort();
  const roles = [...new Set(people.map((p) => p.role).filter(Boolean))].sort();
  return (
    <div className="stack" style={{ gap: 28, maxWidth: 940, margin: '0 auto' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">Edit profile</span>
        <h1>{row.user_id === user.id ? 'Update your strengths' : `Update ${e.name}`}</h1>
      </div>
      <ProfileForm
        mode="edit"
        employeeId={e.id}
        hasReport={e.hasReport}
        teams={teams}
        roles={roles}
        initial={{ name: e.name, email: e.email, role: e.role, team: e.team, testDate: e.testDate ?? '', ranking: e.ranking }}
      />
    </div>
  );
}

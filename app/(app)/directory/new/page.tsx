import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getEmployeeForUser } from '@/lib/db';
import { listPeople } from '@/lib/people';
import ProfileForm from '@/components/ProfileForm';

export default async function NewProfilePage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const user = await requireUser();
  const { for: forWho } = await searchParams;
  const mine = await getEmployeeForUser(user.id);
  const onBehalf = user.isAdmin && (forWho === 'other' || !!mine);
  if (mine && !onBehalf) redirect(`/people/${mine.id}/edit`);
  const people = (await listPeople());
  const teams = [...new Set(people.map((p) => p.team).filter(Boolean))].sort();
  const roles = [...new Set(people.map((p) => p.role).filter(Boolean))].sort();
  return (
    <div className="stack" style={{ gap: 28, maxWidth: 940, margin: '0 auto' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">{onBehalf ? 'Add a colleague' : 'Add your results'}</span>
        <h1>{onBehalf ? 'Add a colleague’s strengths' : 'Add your strengths'}</h1>
        <p className="lede">Upload the PDF from Gallup and we’ll read the themes for you. It takes about a minute.</p>
      </div>
      <ProfileForm
        mode="new"
        onBehalf={onBehalf}
        teams={teams}
        roles={roles}
        initial={{ name: onBehalf ? '' : user.name, email: onBehalf ? '' : user.email, role: '', team: '', testDate: '', ranking: [] }}
      />
    </div>
  );
}

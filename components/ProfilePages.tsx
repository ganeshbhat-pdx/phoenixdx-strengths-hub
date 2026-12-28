import type { Person } from '@/lib/stats';
import ProfileForm from './ProfileForm';

const options = (people: Person[], key: 'team' | 'role') => [...new Set(people.map((p) => p[key]).filter(Boolean))].sort();

export function NewProfile({ people, user, onBehalf = false, sampleReport }: { people: Person[]; user: { name: string; email: string }; onBehalf?: boolean; sampleReport?: () => File }) {
  return (
    <div className="stack" style={{ gap: 'var(--gap)', maxWidth: 940, margin: '0 auto' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">{onBehalf ? 'Add a colleague' : 'Add your results'}</span>
        <h1>{onBehalf ? 'Add a colleague’s strengths' : 'Add your strengths'}</h1>
        <p className="lede">Upload the PDF from Gallup and we’ll read the themes for you. It takes about a minute.</p>
      </div>
      <ProfileForm
        mode="new"
        onBehalf={onBehalf}
        teams={options(people, 'team')}
        roles={options(people, 'role')}
        sampleReport={sampleReport}
        initial={{ name: onBehalf ? '' : user.name, email: onBehalf ? '' : user.email, role: '', team: '', testDate: '', ranking: [] }}
      />
    </div>
  );
}

export function EditProfile({ person: e, people, mine }: { person: Person; people: Person[]; mine: boolean }) {
  return (
    <div className="stack" style={{ gap: 'var(--gap)', maxWidth: 940, margin: '0 auto' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">Edit profile</span>
        <h1>{mine ? 'Update your strengths' : `Update ${e.name}`}</h1>
      </div>
      <ProfileForm
        mode="edit"
        employeeId={e.id}
        hasReport={e.hasReport}
        teams={options(people, 'team')}
        roles={options(people, 'role')}
        initial={{ name: e.name, email: e.email, role: e.role, team: e.team, testDate: e.testDate ?? '', ranking: e.ranking }}
      />
    </div>
  );
}

import type { Person } from '@/lib/stats';
import ProfileForm from './ProfileForm';
import CardPrompt from './CardPrompt';
import GetStarted from './GetStarted';

const options = (people: Person[], key: 'team' | 'role') => [...new Set(people.map((p) => p[key]).filter(Boolean))].sort();
const orgOptions = (people: Person[], except?: number) => ({
  chapters: [...new Set(people.map((p) => p.chapter ?? '').filter(Boolean))].sort(),
  managers: people.filter((p) => p.email && p.id !== except).map((p) => ({ name: p.name, email: p.email })).sort((a, b) => a.name.localeCompare(b.name)),
});

export function NewProfile({ people, user, onBehalf = false, sampleReport }: { people: Person[]; user: { name: string; email: string }; onBehalf?: boolean; sampleReport?: () => File }) {
  return (
    <div className="stack" style={{ gap: 'var(--gap)', maxWidth: 940, margin: '0 auto' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">{onBehalf ? 'Add a colleague' : 'Add your results'}</span>
        <h1>{onBehalf ? 'Add a colleague’s strengths' : 'Add your strengths'}</h1>
        <p className="lede">Upload the PDF from Gallup and we’ll read the themes for you. It takes about a minute.</p>
      </div>
      {!onBehalf && <CardPrompt people={people} myId={null} email={user.email} />}
      {!onBehalf && <GetStarted />}
      <ProfileForm
        mode="new"
        onBehalf={onBehalf}
        lockEmail={!onBehalf}
        org={onBehalf ? orgOptions(people) : undefined}
        teams={options(people, 'team')}
        roles={options(people, 'role')}
        sampleReport={sampleReport}
        initial={{ name: onBehalf ? '' : user.name, email: onBehalf ? '' : user.email, role: '', team: '', testDate: '', ranking: [] }}
      />
    </div>
  );
}

export function EditProfile({ person: e, people, mine, isAdmin = false, sampleReport }: { person: Person; people: Person[]; mine: boolean; isAdmin?: boolean; sampleReport?: () => File }) {
  return (
    <div className="stack" style={{ gap: 'var(--gap)', maxWidth: 940, margin: '0 auto' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">Edit card</span>
        <h1>{mine ? 'Update your card' : `Update ${e.name}`}</h1>
      </div>
      <ProfileForm
        mode="edit"
        employeeId={e.id}
        onBehalf={!mine}
        lockEmail={!isAdmin}
        org={isAdmin ? orgOptions(people, e.id) : undefined}
        hasReport={e.hasReport}
        photo={e.photo}
        teams={options(people, 'team')}
        roles={options(people, 'role')}
        sampleReport={sampleReport}
        initial={{ name: e.name, email: e.email, role: e.role, team: e.team, testDate: e.testDate ?? '', ranking: e.ranking, chapter: e.chapter, manager: e.manager }}
      />
    </div>
  );
}

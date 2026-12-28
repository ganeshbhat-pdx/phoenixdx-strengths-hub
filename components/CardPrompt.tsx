'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarClock, Pencil, UserCheck } from 'lucide-react';
import type { Person } from '@/lib/stats';
import { cardWaitingFor, missing, missingText, retakeDue } from '@/lib/cards';
import { formatDate } from '@/lib/format';
import GlassCard from './GlassCard';
import Avatar from './Avatar';
import { AssessmentLink } from './GetStarted';

/** One nudge at a time for the signed-in person: claim a card made for them, finish it, or take the assessment again. */
export default function CardPrompt({ people, myId, email }: { people: Person[]; myId: number | null; email: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const mine = people.find((p) => p.id === myId);
  const waiting = mine ? null : cardWaitingFor(email, people);

  async function claim(id: number) {
    const res = await fetch(`/api/employees/${id}/claim`, { method: 'POST' });
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'That didn’t work. Please try again.');
    router.push(`/people/${id}/edit`);
    router.refresh();
  }

  if (waiting)
    return (
      <Nudge person={waiting} title="There’s already a card for you" text="Check it’s yours, then fill in anything that’s missing." error={error}>
        <button className="btn btn-primary" onClick={() => claim(waiting.id)}>
          <UserCheck size={20} aria-hidden /> Yes, this is me
        </button>
        <Link href={`/people/${waiting.id}`} className="btn btn-glass">
          Look at it first
        </Link>
      </Nudge>
    );
  if (mine && missing(mine).length)
    return (
      <Nudge person={mine} title="Your card is nearly finished" text={`It still needs your ${missingText(mine)}.`}>
        <Link href={`/people/${mine.id}/edit`} className="btn btn-primary">
          <Pencil size={18} aria-hidden /> Finish my card
        </Link>
      </Nudge>
    );
  if (mine && retakeDue(mine.testDate)) return <RetakeNudge person={mine} mine />;
  return null;
}

export function RetakeNudge({ person: p, mine }: { person: Person; mine: boolean }) {
  return (
    <Nudge
      icon={<CalendarClock size={44} color="#b45309" aria-hidden />}
      person={p}
      title={mine ? 'It’s time to take CliftonStrengths again' : `${p.name.split(' ')[0]} is due to take CliftonStrengths again`}
      text={`The last result is from ${formatDate(p.testDate)}, more than four years ago. ${mine ? 'Your' : 'Their'} earlier results stay in the history, so you can compare them.`}
    >
      {mine ? (
        <>
          <AssessmentLink className="btn btn-primary">Take it again</AssessmentLink>
          <Link href={`/people/${p.id}/edit`} className="btn btn-glass">
            Add my new report
          </Link>
        </>
      ) : (
        p.email && (
          <a href={reminder(p)} className="btn btn-primary">
            Email a reminder
          </a>
        )
      )}
    </Nudge>
  );
}

/** Opens a ready-written email in the sender's own mail app. */
export function reminder(p: Person) {
  const body = `Hi ${p.name.split(' ')[0]},\n\nYour CliftonStrengths results are from ${formatDate(p.testDate)}, so it’s a good time to take the assessment again.\n\nStart from the Strengths Hub: sign in, then choose “Take it again”. When you have your new report, add it to your card and you can compare the two.\n\nThank you`;
  return `mailto:${p.email}?subject=${encodeURIComponent('Time to take CliftonStrengths again')}&body=${encodeURIComponent(body)}`;
}

function Nudge({ person, icon, title, text, error, children }: { person: Person; icon?: React.ReactNode; title: string; text: string; error?: string; children: React.ReactNode }) {
  return (
    <GlassCard className="pad-sm nudge">
      <div className="spread">
        <div className="row" style={{ flexWrap: 'nowrap', flex: '1 1 420px' }}>
          {icon ?? <Avatar name={person.name} ranking={person.ranking} photo={person.photo} size={56} />}
          <div className="stack" style={{ gap: 4 }}>
            <h3>{title}</h3>
            <p>{text}</p>
            {error && <p className="error">{error}</p>}
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          {children}
        </div>
      </div>
    </GlassCard>
  );
}

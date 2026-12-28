'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarClock, Mail, Network, Pencil, Plus, ShieldCheck, UserRound } from 'lucide-react';
import type { Person } from '@/lib/stats';
import { missing, missingText, retakeDue } from '@/lib/cards';
import { readStaffList, type FolderFile } from '@/lib/folder';
import { orgChanges } from '@/lib/org';
import { formatDate } from '@/lib/format';
import GlassCard from '@/components/GlassCard';
import Avatar from '@/components/Avatar';
import ImportFolder from '@/components/ImportFolder';
import { reminder } from '@/components/CardPrompt';
import s from './admin.module.css';

export interface AdminPerson {
  email: string;
  name: string;
  /** Set in the site's private settings, so it can't be removed here. */
  fixed: boolean;
}

export default function AdminView({ people, admins, me, sampleFolder, sampleOrg, after }: { people: Person[]; admins: AdminPerson[]; me: string; sampleFolder?: () => FolderFile[]; sampleOrg?: () => string; after?: React.ReactNode }) {
  const gaps = people.filter((p) => missing(p).length);
  const due = people.filter((p) => retakeDue(p.testDate)).sort((a, b) => a.testDate!.localeCompare(b.testDate!));
  return (
    <div className="stack" style={{ gap: 'var(--gap)' }}>
      <div className="spread">
        <div className="stack" style={{ gap: 8 }}>
          <span className="eyebrow">Admin</span>
          <h1>Look after everyone’s cards</h1>
          <p className="lede">Add people in bulk, fill gaps, and choose who else is an admin.</p>
        </div>
        <Link href="/directory/new?for=other" className="btn btn-glass btn-lg">
          <Plus size={22} aria-hidden /> Add one person
        </Link>
      </div>

      <ImportFolder people={people} sample={sampleFolder} after={after} />

      <div className="grid-2">
        <Access people={people} admins={admins} me={me} />
        <OrgFile people={people} sample={sampleOrg} />
      </div>

      <div className="grid-2">
        <GlassCard className="pad stack">
          <h2>Cards with gaps</h2>
          <PeopleList
            people={gaps}
            empty="Every card is complete."
            line={(p) => `Needs ${missingText(p)}`}
            action={(p) => (
              <Link href={`/people/${p.id}/edit`} className={s.round} aria-label={`Fill in ${p.name}’s card`} title="Fill in">
                <Pencil size={18} aria-hidden />
              </Link>
            )}
          />
        </GlassCard>
        <GlassCard className="pad stack">
          <h2>Due to take it again</h2>
          <PeopleList
            people={due}
            empty="No results are more than four years old."
            line={(p) => `Last taken ${formatDate(p.testDate)}`}
            action={(p) =>
              p.email ? (
                <a href={reminder(p)} className={s.round} aria-label={`Email ${p.name} a reminder`} title="Email a reminder">
                  <Mail size={18} aria-hidden />
                </a>
              ) : (
                <CalendarClock size={20} aria-hidden />
              )
            }
          />
          {due.length > 0 && <p className="small muted foot">They also see a reminder on their own card when they sign in.</p>}
        </GlassCard>
      </div>
    </div>
  );
}

function PeopleList({ people, empty, line, action }: { people: Person[]; empty: string; line: (p: Person) => string; action: (p: Person) => React.ReactNode }) {
  const [all, setAll] = useState(false);
  if (!people.length) return <p>{empty}</p>;
  return (
    <>
      <ul className={s.list}>
        {people.slice(0, all ? undefined : 5).map((p) => (
          <li key={p.id}>
            <Avatar name={p.name} ranking={p.ranking} photo={p.photo} size={46} />
            <div style={{ minWidth: 0 }}>
              <Link href={`/people/${p.id}`} className={s.name}>
                {p.name}
              </Link>
              <div className="small muted">{line(p)}</div>
            </div>
            {action(p)}
          </li>
        ))}
      </ul>
      {people.length > 5 && !all && (
        <button type="button" className="btn btn-glass" style={{ justifySelf: 'start' }} onClick={() => setAll(true)}>
          Show all {people.length}
        </button>
      )}
    </>
  );
}

function Access({ people, admins, me }: { people: Person[]; admins: AdminPerson[]; me: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sure, setSure] = useState('');
  async function send(method: 'POST' | 'DELETE', who: string) {
    setError('');
    const res = await fetch('/api/access', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: who }) });
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'That didn’t work. Please try again.');
    setEmail('');
    setSure('');
    router.refresh();
  }
  return (
    <GlassCard className="pad stack">
      <h2>Admins</h2>
      <div className={s.levels}>
        <div>
          <ShieldCheck size={26} aria-hidden />
          <div>
            <strong>Admins</strong>
            <p className="small">Add people in bulk, edit or remove any card, see everyone’s history, and make others admins.</p>
          </div>
        </div>
        <div>
          <UserRound size={26} aria-hidden />
          <div>
            <strong>Everyone else</strong>
            <p className="small">Explore the hub. Create and edit only their own card and report.</p>
          </div>
        </div>
      </div>
      <span className="label">Admins now</span>
      <ul className={s.access}>
        {admins.map((h) => (
          <li key={h.email}>
            <div style={{ minWidth: 0 }}>
              <strong style={{ color: 'var(--navy)' }}>{h.name || h.email}</strong>
              {h.name && <div className="small muted" style={{ overflowWrap: 'anywhere' }}>{h.email}</div>}
            </div>
            {h.email === me ? (
              <span className="muted">You</span>
            ) : h.fixed ? null : (
              <button type="button" className="btn btn-glass" onClick={() => (sure === h.email ? send('DELETE', h.email) : setSure(h.email))}>
                {sure === h.email ? 'Yes, remove' : 'Remove'}
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className={s.add}
        onSubmit={(e) => {
          e.preventDefault();
          send('POST', email);
        }}
      >
        <label className="field">
          <span>Make someone an admin</span>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} list="could-be-admin" autoComplete="off" placeholder="Choose a person or type their email" />
          <datalist id="could-be-admin">
            {people
              .filter((p) => p.email && !admins.some((h) => h.email === p.email))
              .map((p) => (
                <option key={p.id} value={p.email}>
                  {p.name}
                </option>
              ))}
          </datalist>
        </label>
        <button className="btn btn-navy" type="submit">
          Make admin
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </GlassCard>
  );
}

function OrgFile({ people, sample }: { people: Person[]; sample?: () => string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [csv, setCsv] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const plan = useMemo(() => (csv ? orgChanges(readStaffList(csv), people) : null), [csv, people]);
  const onChart = people.filter((p) => p.manager).length;
  function open(text: string) {
    setNote(readStaffList(text).length ? '' : 'We couldn’t find a name column in that file. It needs one, plus a column for manager, chapter, role or team.');
    setCsv(readStaffList(text).length ? text : '');
  }
  async function save() {
    setBusy(true);
    const res = await fetch('/api/org', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csv }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setNote(res.ok ? `${data.changed} ${data.changed === 1 ? 'card' : 'cards'} updated.` : (data.error ?? 'That didn’t work. Please try again.'));
    if (res.ok) setCsv('');
    router.refresh();
  }
  return (
    <GlassCard className="pad stack">
      <h2>Org chart</h2>
      <p>
        {onChart} of {people.length} people are linked to a manager. Add an export from your HR system, saved as CSV, with a name or email and any of these columns: manager, chapter, role, team.
      </p>
      <div className="row">
        <button type="button" className={`btn ${plan ? 'btn-glass' : 'btn-navy'}`} onClick={() => input.current?.click()}>
          <Network size={20} aria-hidden /> Choose an org chart file
        </button>
        {sample && !plan && (
          <button type="button" className="btn btn-glass" onClick={() => open(sample())}>
            Use a sample
          </button>
        )}
        <input ref={input} type="file" accept=".csv,text/csv" hidden aria-label="Org chart file" onChange={async (e) => (e.target.files?.[0] && open(await e.target.files[0].text()), input.current && (input.current.value = ''))} />
      </div>
      <Link href="/hub?view=org" style={{ fontWeight: 700, justifySelf: 'start' }}>
        See the chart
      </Link>
      {plan && (
        <div className={s.plan}>
          <strong>{plan.changes.length ? `${plan.changes.length} ${plan.changes.length === 1 ? 'card' : 'cards'} will change` : 'Nothing to change'}</strong>
          <ul>
            {plan.changes.slice(0, 6).map((c) => {
              const was = people.find((p) => p.id === c.id)!;
              const boss = people.find((p) => p.email === c.manager)?.name ?? c.manager;
              const what = [c.manager !== (was.manager ?? '') && `reports to ${boss}`, c.chapter !== (was.chapter ?? '') && `chapter ${c.chapter}`, c.role !== was.role && `role ${c.role}`, c.team !== was.team && `team ${c.team}`, c.email !== was.email && 'email added'].filter(Boolean);
              return (
                <li key={c.id}>
                  <b>{c.name}</b>: {what.join(', ')}
                </li>
              );
            })}
            {plan.changes.length > 6 && <li>and {plan.changes.length - 6} more</li>}
          </ul>
          {plan.same > 0 && <p className="small muted">{plan.same} already match.</p>}
          {plan.unknown.length > 0 && <p className="small muted">Not in the hub yet: {plan.unknown.slice(0, 5).join(', ')}{plan.unknown.length > 5 && ` and ${plan.unknown.length - 5} more`}.</p>}
          <div className="row">
            {plan.changes.length > 0 && (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>
                {busy ? 'Saving…' : 'Update the org chart'}
              </button>
            )}
            <button type="button" className="btn btn-glass" onClick={() => setCsv('')}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {note && <p role="status" style={{ fontWeight: 600, color: 'var(--navy)' }}>{note}</p>}
    </GlassCard>
  );
}

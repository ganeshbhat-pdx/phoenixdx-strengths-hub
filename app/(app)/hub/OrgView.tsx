'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { groupBy, groupDomainMix, leadDomain, signatureThemes, themeCounts, type Person } from '@/lib/stats';
import { domain as getDomain } from '@/lib/strengths';
import { ask, everyoneUnder, reportsOf, topOfChart, type Answer } from '@/lib/org';
import { jobLine } from '@/lib/cards';
import { Search } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import Avatar from '@/components/Avatar';
import ThemeChip from '@/components/ThemeChip';
import { DomainBar, DomainRing, ThemeBars } from '@/components/viz';
import PersonLine from './PersonLine';
import s from './org.module.css';

/** Everything about one group of people: balance, common themes, and each smaller group inside it. */
export function Breakdown({ answer, everyone }: { answer: Answer; everyone: Person[] }) {
  const { people, by, title } = answer;
  if (!people.length)
    return (
      <GlassCard className="pad stack">
        <h2>{title}</h2>
        <p>No one matches that yet.</p>
      </GlassCard>
    );
  const mix = groupDomainMix(people);
  const groups = by ? [...groupBy(people, by)] : [];
  return (
    <>
      <GlassCard className="pad stack">
        <div className="spread">
          <h2>{title}</h2>
          <span className="muted num-face" style={{ fontWeight: 600 }}>
            {people.length} {people.length === 1 ? 'person' : 'people'}
          </span>
        </div>
        <div className={s.split}>
          <div className="stack" style={{ justifyItems: 'center' }}>
            <DomainRing mix={mix} />
            <div style={{ width: '100%' }}>
              <DomainBar mix={mix} />
            </div>
          </div>
          <div className="stack" style={{ gap: 14 }}>
            <h3>Most common themes</h3>
            <ThemeBars counts={themeCounts(people)} total={people.length} limit={7} />
          </div>
        </div>
      </GlassCard>
      {groups.length > 1 && (
        <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(420px, 100%), 1fr))' }}>
          {groups.map(([name, members]) => (
            <GlassCard key={name} className="pad col">
              <div className="spread" style={{ flexWrap: 'nowrap' }}>
                <h3 className="clip">{name}</h3>
                <span className="muted num-face">{members.length}</span>
              </div>
              <DomainBar mix={groupDomainMix(members)} height={14} />
              <div className="stack" style={{ gap: 10 }}>
                <span className="label">Stands out for</span>
                <div className="chips">
                  {signatureThemes(members, everyone, 5, 3).map((x) => (
                    <ThemeChip key={x.theme} name={x.theme} />
                  ))}
                </div>
              </div>
              <div className="stack" style={{ gap: 12, paddingTop: 6 }}>
                {members.map((p) => (
                  <PersonLine key={p.id} p={p} sub={p.role || jobLine(p)} />
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
      {groups.length < 2 && (
        <GlassCard className="pad">
          <div className={s.people}>
            {people.map((p) => (
              <PersonLine key={p.id} p={p} />
            ))}
          </div>
        </GlassCard>
      )}
    </>
  );
}

/** A question box for groups, chapters, managers and themes. */
export function AskBar({ people, onAnswer }: { people: Person[]; onAnswer: (a: Answer | null) => void }) {
  const [q, setQ] = useState('');
  const [miss, setMiss] = useState(false);
  const [shown, setShown] = useState(false);
  const boss = topOfChart(people)[0];
  const lead = boss && reportsOf(boss, people).find((p) => reportsOf(p, people).length);
  const has = (word: string) => people.some((p) => p.chapter?.toLowerCase().startsWith(word));
  const examples = [has('dev') && 'Show me the dev chapters breakdown', has('sales') && 'Who has Strategic in Sales?', lead && `${lead.name.split(' ')[0]}’s team`].filter((x): x is string => !!x);
  function go(text: string) {
    setQ(text);
    const a = text.trim() ? ask(text, people) : null;
    setMiss(!!text.trim() && !a);
    setShown(!!a);
    onAnswer(a);
  }
  return (
    <GlassCard className="pad-sm">
      <form
        className="stack"
        style={{ gap: 14 }}
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
      >
        <label className="field">
          <span>Ask about a chapter, a team, a manager or a theme</span>
          <span className={s.ask}>
            <Search size={20} aria-hidden />
            <input className="input" value={q} onChange={(e) => (setQ(e.target.value), !e.target.value && go(''))} placeholder="For example, show me the dev chapters breakdown" />
            <button className="btn btn-primary" type="submit">
              Ask
            </button>
          </span>
        </label>
        {miss && (
          <p role="status">We couldn’t match that to a chapter, team, manager or theme. Try one of these:</p>
        )}
        <div className="row" style={{ gap: 10 }}>
          {examples.map((x) => (
            <button key={x} type="button" className={s.example} onClick={() => go(x)}>
              {x}
            </button>
          ))}
          {shown && (
            <button type="button" className={s.clear} onClick={() => go('')}>
              Clear
            </button>
          )}
        </div>
      </form>
    </GlassCard>
  );
}

export function OrgView({ people }: { people: Person[] }) {
  const tops = topOfChart(people);
  const [picked, setPicked] = useState<number | null>(null);
  if (!tops.length)
    return (
      <GlassCard className="pad stack">
        <h2>No org chart yet</h2>
        <p>Someone with HR access can add one from the HR tools page. Each person’s manager and chapter come from it.</p>
      </GlassCard>
    );
  const person = people.find((p) => p.id === picked) ?? tops[0];
  const under = everyoneUnder(person, people);
  const placed = new Set(tops.flatMap((t) => [t.id, ...everyoneUnder(t, people).map((p) => p.id)]));
  const loose = people.filter((p) => !placed.has(p.id));

  const node = (p: Person, big = false) => {
    const n = everyoneUnder(p, people).length;
    return (
      <button type="button" className={s.node} data-on={p.id === person.id || undefined} data-big={big || undefined} style={{ '--c': getDomain(leadDomain(p)).colour } as React.CSSProperties} aria-pressed={p.id === person.id} onClick={() => setPicked(p.id)}>
        <Avatar name={p.name} ranking={p.ranking} photo={p.photo} size={big ? 56 : 36} />
        <span>
          <strong>{p.name}</strong>
          <small>{p.role || jobLine(p)}</small>
        </span>
        {n > 0 && <em className="num-face">{n}</em>}
      </button>
    );
  };
  const branch = (p: Person): React.ReactNode => {
    const kids = reportsOf(p, people);
    return (
      <li key={p.id}>
        {node(p)}
        {kids.length > 0 && <ul>{kids.map(branch)}</ul>}
      </li>
    );
  };

  return (
    <>
      <GlassCard className="pad stack">
        <div className="stack" style={{ gap: 6 }}>
          <h2>Org chart</h2>
          <p className="muted">Choose anyone to see the strengths of everyone who reports up to them. The edge colour is the domain a person leads with.</p>
        </div>
        {tops.map((t) => (
          <div key={t.id} className={s.chart}>
            <div className={s.top}>{node(t, true)}</div>
            <div className={s.cols}>
              {reportsOf(t, people)
                .sort((a, b) => everyoneUnder(b, people).length - everyoneUnder(a, people).length)
                .map((p) => (
                  <ul key={p.id} className={s.tree}>
                    {branch(p)}
                  </ul>
                ))}
            </div>
          </div>
        ))}
        {loose.length > 0 && (
          <p className="small muted">
            Not on the chart yet: {loose.slice(0, 8).map((p) => p.name).join(', ')}
            {loose.length > 8 && ` and ${loose.length - 8} more`}.
          </p>
        )}
      </GlassCard>
      <AnimatePresence mode="wait">
        <motion.div key={person.id} className="stack" style={{ gap: 'var(--gap)' }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <Breakdown
            everyone={people}
            answer={under.length ? { title: `Everyone under ${person.name}`, people: under, by: new Set(under.map((p) => p.chapter)).size > 1 ? 'chapter' : null } : { title: person.name, people: [person], by: null }}
          />
        </motion.div>
      </AnimatePresence>
    </>
  );
}

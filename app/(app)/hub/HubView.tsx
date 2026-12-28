'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { DOMAINS, THEMES, findTheme, domain as getDomain, type DomainId } from '@/lib/strengths';
import {
  closestPairs,
  groupBy,
  groupDomainMix,
  leadDomain,
  percent,
  signatureThemes,
  sortByDomain,
  sortByTheme,
  themeCounts,
  type Person,
} from '@/lib/stats';
import { replaceUrl } from '@/lib/url';
import TeamDuel from './TeamDuel';
import PersonLine from './PersonLine';
import { AskBar, Breakdown, OrgView } from './OrgView';
import type { Answer } from '@/lib/org';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import { jobLine } from '@/lib/cards';
import Avatar from '@/components/Avatar';
import EmptyState from '@/components/EmptyState';
import { DomainBar, DomainRing, ThemeBars } from '@/components/viz';

const VIEWS = [
  { id: 'company', label: 'Whole company' },
  { id: 'teams', label: 'Compare by team' },
  { id: 'roles', label: 'Compare by role' },
  { id: 'chapters', label: 'Compare by chapter' },
  { id: 'org', label: 'Org chart' },
  { id: 'domain', label: 'Sort by domain (for example, Influencing for leadership)' },
  { id: 'theme', label: 'Spotlight one theme' },
  { id: 'groups', label: 'Groups who share a theme' },
  { id: 'pairs', label: 'Closest pairs' },
] as const;
type ViewId = (typeof VIEWS)[number]['id'];

const EASE = [0.22, 1, 0.36, 1] as const;

export default function HubView({ people, initial }: { people: Person[]; initial: { view?: string; theme?: string; domain?: string } }) {
  const [view, setView] = useState<ViewId>((VIEWS.find((v) => v.id === initial.view)?.id ?? 'company') as ViewId);
  const [themeName, setThemeName] = useState(findTheme(initial.theme ?? '')?.name ?? 'Achiever');
  const [domainId, setDomainId] = useState<DomainId>((DOMAINS.find((d) => d.id === initial.domain)?.id ?? 'influencing') as DomainId);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [depth, setDepth] = useState<5 | 10>(5);

  // Follow links that open another view while the hub is already showing.
  useEffect(() => {
    const v = VIEWS.find((x) => x.id === initial.view)?.id;
    if (v) setView(v);
    setAnswer(null);
    const t = findTheme(initial.theme ?? '');
    if (t) setThemeName(t.name);
    const d = DOMAINS.find((x) => x.id === initial.domain);
    if (d) setDomainId(d.id);
  }, [initial]);

  // Keep the address bar in step so a view can be bookmarked or shared.
  useEffect(() => {
    const q = new URLSearchParams({ view });
    if (view === 'theme') q.set('theme', themeName);
    if (view === 'domain') q.set('domain', domainId);
    replaceUrl(`/hub?${q}`);
  }, [view, themeName, domainId]);

  return (
    <div className="stack" style={{ gap: 'var(--gap)' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">Hub</span>
        <h1>Strengths at a glance</h1>
        <p className="lede">Pick a view to see how themes spread across PhoenixDX. Everything updates as people add results.</p>
      </div>

      {people.length > 0 && <AskBar people={people} onAnswer={setAnswer} />}

      <GlassCard className="pad-sm unstick-sm" style={{ position: 'sticky', top: 92, zIndex: 20, background: 'rgba(255,255,255,.9)' }}>
        <div className="row" style={{ alignItems: 'end' }}>
          <label className="field" style={{ flex: '2 1 320px' }}>
            <span>View</span>
            <select className="select" value={view} onChange={(e) => (setView(e.target.value as ViewId), setAnswer(null))} style={{ fontSize: '1.1rem' }}>
              {VIEWS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          {view === 'theme' && (
            <label className="field" style={{ flex: '1 1 240px' }}>
              <span>Theme</span>
              <select className="select" value={themeName} onChange={(e) => setThemeName(e.target.value)}>
                {DOMAINS.map((d) => (
                  <optgroup key={d.id} label={d.name}>
                    {THEMES.filter((t) => t.domain === d.id).map((t) => (
                      <option key={t.name}>{t.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          {view === 'domain' && (
            <label className="field" style={{ flex: '1 1 260px' }}>
              <span>Domain</span>
              <select className="select" value={domainId} onChange={(e) => setDomainId(e.target.value as DomainId)}>
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                    {d.id === 'influencing' ? ' (leadership and voice)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(view === 'company' || view === 'groups') && (
            <label className="field" style={{ flex: '1 1 200px' }}>
              <span>Count themes in</span>
              <select className="select" value={depth} onChange={(e) => setDepth(Number(e.target.value) as 5 | 10)}>
                <option value={5}>Top five</option>
                <option value={10}>Top ten</option>
              </select>
            </label>
          )}
        </div>
      </GlassCard>

      {people.length === 0 ? (
        <EmptyState />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={answer ? answer.title : `${view}-${themeName}-${domainId}-${depth}`}
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
            transition={{ duration: 0.45, ease: EASE }}
            className="stack"
            style={{ gap: 'var(--gap)' }}
          >
            {answer ? (
              <Breakdown answer={answer} everyone={people} />
            ) : (
              <>
                {view === 'company' && <CompanyView people={people} depth={depth} />}
                {view === 'teams' && <CompareView people={people} by="team" />}
                {view === 'roles' && <CompareView people={people} by="role" />}
                {view === 'domain' && <DomainView people={people} d={domainId} />}
                {view === 'theme' && <ThemeView people={people} name={themeName} />}
                {view === 'groups' && <GroupsView people={people} depth={depth} />}
                {view === 'pairs' && <PairsView people={people} />}
                {view === 'chapters' && (people.some((p) => p.chapter) ? <CompareView people={people.filter((p) => p.chapter)} by="chapter" /> : <OrgView people={[]} />)}
                {view === 'org' && <OrgView people={people} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

function CompanyView({ people, depth }: { people: Person[]; depth: number }) {
  const counts = themeCounts(people, depth);
  const mix = groupDomainMix(people);
  const leads = DOMAINS.map((d) => ({ d, n: people.filter((p) => leadDomain(p) === d.id).length }));
  const rare = counts.filter((c) => c.count > 0).slice(-6).reverse();
  const absent = counts.filter((c) => c.count === 0);
  return (
    <>
      <div className="grid-2 wide-right">
        <GlassCard className="pad stack" style={{ justifyItems: 'center' }}>
          <h2 style={{ justifySelf: 'start' }}>Domain balance</h2>
          <DomainRing mix={mix} size={250} label="Company leads with" />
          <div style={{ width: '100%' }}>
            <DomainBar mix={mix} />
          </div>
        </GlassCard>
        <GlassCard className="pad stack">
          <h2>Where people lead from</h2>
          <p className="muted">Each person’s strongest domain, based on their top ten.</p>
          <div className="grid-2">
            {leads.map(({ d, n }) => (
              <div key={d.id} style={{ borderRadius: 22, padding: 20, background: d.soft, border: `1px solid ${d.colour}33` }}>
                <div style={{ fontFamily: 'var(--display)', fontSize: '2.6rem', fontWeight: 700, color: d.colour, lineHeight: 1 }}>{n}</div>
                <div style={{ fontWeight: 700, color: 'var(--navy)', marginTop: 6 }}>{d.name}</div>
                <div className="small muted">{percent(people.length ? n / people.length : 0)} of people</div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
      <GlassCard className="pad stack">
        <h2>All 34 themes, by how many people hold them in their top {depth === 5 ? 'five' : 'ten'}</h2>
        <ThemeBars counts={counts} total={people.length} limit={34} />
      </GlassCard>
      <div className="grid-2">
        <GlassCard className="pad stack">
          <h2>Distinctive themes</h2>
          <p className="muted">Themes few people lead with. These colleagues bring a perspective that’s less common here.</p>
          <div className="stack" style={{ gap: 14 }}>
            {rare.map((c) => (
              <div key={c.theme} className="stack" style={{ gap: 8 }}>
                <ThemeChip name={c.theme} />
                <div className="small muted">{c.people.map((p) => p.name).join(', ')}</div>
              </div>
            ))}
          </div>
        </GlassCard>
        <GlassCard className="pad stack">
          <h2>Not yet in anyone’s top {depth === 5 ? 'five' : 'ten'}</h2>
          {absent.length ? (
            <div className="chips">
              {absent.map((c) => (
                <ThemeChip key={c.theme} name={c.theme} />
              ))}
            </div>
          ) : (
            <p>Every theme is represented.</p>
          )}
          <p className="small muted">This changes as more people add their results.</p>
        </GlassCard>
      </div>
    </>
  );
}

function CompareView({ people, by }: { people: Person[]; by: 'team' | 'role' | 'chapter' }) {
  const groups = groupBy(people, by);
  const word = by;
  return (
    <>
      <TeamDuel groups={groups} word={word} />
      <GlassCard className="pad stack">
        <h2>Theme map by {word}</h2>
        <p className="muted">Each dot shows how many people in the {word} hold that theme in their top five. Bigger, stronger dots mean more people.</p>
        <Heatmap groups={groups} />
      </GlassCard>
      <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(420px, 100%), 1fr))' }}>
        {[...groups.entries()].map(([name, members]) => {
          const sig = signatureThemes(members, people, 5, 4);
          return (
            <GlassCard key={name} className="pad col">
              <div className="spread" style={{ flexWrap: 'nowrap' }}>
                <h2 className="clip" style={{ fontSize: '1.35rem' }}>
                  {name}
                </h2>
                <span className="muted num-face" style={{ fontWeight: 600 }}>
                  {members.length} {members.length === 1 ? 'person' : 'people'}
                </span>
              </div>
              <DomainBar mix={groupDomainMix(members)} height={14} />
              <div className="stack" style={{ gap: 10 }}>
                <span className="label">Signature themes</span>
                <div className="chips">
                  {sig.map((s) => (
                    <span key={s.theme} title={`${s.count} of ${members.length} in this ${word}; ${percent(s.companyShare)} across the company`}>
                      <ThemeChip name={s.theme} />
                    </span>
                  ))}
                </div>
              </div>
              <span className="small muted foot">Themes this {word} holds more often than the company overall.</span>
              <div className="row" style={{ gap: 8 }}>
                {members.slice(0, 14).map((m) => (
                  <Link key={m.id} href={`/people/${m.id}`} title={`${m.name}, ${jobLine(m)}`}>
                    <Avatar name={m.name} ranking={m.ranking} photo={m.photo} size={40} />
                  </Link>
                ))}
                {members.length > 14 && <span className="muted">+{members.length - 14}</span>}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </>
  );
}

function Heatmap({ groups }: { groups: Map<string, Person[]> }) {
  const rows = [...groups.entries()];
  return (
    <div style={{ overflowX: 'auto', paddingBottom: 6 }}>
      <table style={{ borderCollapse: 'separate', borderSpacing: 3, minWidth: 34 * 28 + 200 }}>
        <thead>
          <tr>
            <th />
            {THEMES.map((t) => (
              <th key={t.name} style={{ height: 130, verticalAlign: 'bottom', padding: 0 }}>
                <div
                  style={{
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: 'var(--navy)',
                    whiteSpace: 'nowrap',
                    margin: '0 auto',
                  }}
                >
                  {t.name}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, members]) => {
            const counts = new Map(themeCounts(members).map((c) => [c.theme, c]));
            return (
              <tr key={name}>
                <th style={{ textAlign: 'right', paddingRight: 12, fontWeight: 700, color: 'var(--navy)', whiteSpace: 'nowrap' }}>{name}</th>
                {THEMES.map((t) => {
                  const c = counts.get(t.name)!;
                  const s = c.share;
                  return (
                    <td key={t.name} style={{ width: 26, height: 26, padding: 0, textAlign: 'center' }} title={`${name}: ${c.count} of ${members.length} have ${t.name} in their top five`}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: s ? 10 + s * 14 : 6,
                          height: s ? 10 + s * 14 : 6,
                          borderRadius: '50%',
                          background: s ? t.colour : 'rgba(5,19,39,.1)',
                          opacity: s ? 0.45 + s * 0.55 : 1,
                          boxShadow: s ? `0 2px 8px -2px ${t.colour}` : undefined,
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DomainView({ people, d }: { people: Person[]; d: DomainId }) {
  const rows = sortByDomain(people, d);
  const dm = getDomain(d);
  return (
    <GlassCard className="pad stack">
      <div className="stack" style={{ gap: 6 }}>
        <h2 style={{ color: dm.colour }}>{dm.name}</h2>
        <p>{dm.blurb}</p>
        <p className="small muted">
          Sorted by how much of each person’s top ten sits in this domain. It describes how people tend to work, not how well.
        </p>
      </div>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid' }}>
        {rows.map(({ person, share, themes }, i) => (
          <motion.li
            key={person.id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i, 20) * 0.03, ease: EASE }}
            style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 0.8fr) minmax(0, 1.9fr)', gap: 28, alignItems: 'center', padding: '16px 0', borderTop: '1px solid var(--hairline)' }}
            className="domain-row"
          >
            <PersonLine p={person} />
            <div className="row" style={{ flexWrap: 'nowrap', gap: 12 }}>
              <div className="bar-track" style={{ flex: 1, height: 14 }}>
                <motion.div
                  className="bar-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${share * 100}%` }}
                  transition={{ duration: 0.9, delay: 0.1 + Math.min(i, 20) * 0.03, ease: EASE }}
                  style={{ background: dm.colour }}
                />
              </div>
              <strong className="num-face" style={{ color: 'var(--navy)', width: 52, textAlign: 'right' }}>{percent(share)}</strong>
            </div>
            <div className="chips">
              {themes.length ? themes.map((t) => <ThemeChip key={t} name={t} rank={person.ranking.indexOf(t) + 1} />) : <span className="small muted">None in top ten</span>}
            </div>
          </motion.li>
        ))}
      </ol>
      <style>{`@media (max-width: 900px){ .domain-row{ grid-template-columns: minmax(0, 1fr) !important; gap: 14px !important; } }`}</style>
    </GlassCard>
  );
}

function ThemeView({ people, name }: { people: Person[]; name: string }) {
  const t = findTheme(name)!;
  const rows = sortByTheme(people, name);
  const bands = [
    { label: 'In their top five', test: (r: number | null) => r !== null && r <= 5 },
    { label: 'Ranks 6 to 10', test: (r: number | null) => r !== null && r > 5 && r <= 10 },
    { label: 'Ranks 11 to 34', test: (r: number | null) => r !== null && r > 10 },
    { label: 'Not in their report (Top 5 reports only)', test: (r: number | null) => r === null },
  ];
  return (
    <>
      <GlassCard className="pad" style={{ background: `linear-gradient(120deg, color-mix(in srgb, ${t.colour} 18%, white), rgba(255,255,255,.7))` }}>
        <div className="row" style={{ gap: 20 }}>
          <span style={{ width: 64, height: 64, borderRadius: '50%', background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,.8), transparent 40%), ${t.colour}`, boxShadow: `0 12px 30px -8px ${t.colour}` }} />
          <div>
            <h2>{t.name}</h2>
            <p style={{ color: 'var(--navy)' }}>{t.blurb}</p>
            <p className="small" style={{ color: getDomain(t.domain).colour, fontWeight: 700 }}>
              {getDomain(t.domain).name}
            </p>
          </div>
        </div>
      </GlassCard>
      <div className="grid-2">
        {bands.map((b) => {
          const list = rows.filter((r) => b.test(r.rank));
          if (!list.length) return null;
          return (
            <GlassCard key={b.label} className="pad stack" style={list.length > 6 ? { gridColumn: '1 / -1' } : undefined}>
              <h3>
                {b.label} <span className="muted">({list.length})</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: list.length > 6 ? 'repeat(auto-fit, minmax(min(380px, 100%), 1fr))' : 'minmax(0, 1fr)', gap: '14px 56px' }}>
                {list.map(({ person, rank }) => (
                  <PersonLine
                    key={person.id}
                    p={person}
                    right={
                      rank && (
                        <span className="num-face" style={{ minWidth: 62, textAlign: 'center', fontWeight: 700, color: 'var(--navy)', background: `color-mix(in srgb, ${t.colour} 24%, white)`, borderRadius: 999, padding: '6px 10px' }}>
                          #{rank}
                        </span>
                      )
                    }
                  />
                ))}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </>
  );
}

function GroupsView({ people, depth }: { people: Person[]; depth: number }) {
  const groups = themeCounts(people, depth).filter((c) => c.count >= 2);
  if (!groups.length)
    return (
      <GlassCard className="pad">
        <p>Groups appear once two or more people share a theme in their top {depth === 5 ? 'five' : 'ten'}.</p>
      </GlassCard>
    );
  return (
    <div className="cards">
      {groups.map((g) => {
        const t = findTheme(g.theme)!;
        return (
          <GlassCard key={g.theme} interactive className="pad-sm stack" style={{ gap: 16 }}>
            <div className="spread">
              <ThemeChip name={g.theme} size="lg" />
              <strong style={{ color: 'var(--navy)' }}>{g.count} people</strong>
            </div>
            <p className="small muted" style={{ minHeight: '3.1em' }}>
              {t.blurb}
            </p>
            <div className="stack" style={{ gap: 10 }}>
              {g.people.map((p) => (
                <PersonLine key={p.id} p={p} sub={p.role || jobLine(p)} right={<span className="small muted num-face">#{p.ranking.indexOf(g.theme) + 1}</span>} />
              ))}
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}

function PairsView({ people }: { people: Person[] }) {
  const pairs = closestPairs(people, 18);
  if (!pairs.length)
    return (
      <GlassCard className="pad">
        <p>Pairs appear once at least two people have added results.</p>
      </GlassCard>
    );
  return (
    <>
      <style>{`@media (max-width: 560px){ .pair{ grid-template-columns: minmax(0, 1fr) auto !important; } .pair > :last-child{ grid-column: 1 / -1; } }`}</style>
      <p className="muted">People whose strongest themes overlap the most. Great for pairing up, mentoring or simply a coffee.</p>
      <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(420px, 100%), 1fr))' }}>
        {pairs.map((pr) => (
          <GlassCard key={`${pr.a.id}-${pr.b.id}`} interactive className="pad-sm stack" style={{ gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)', gap: 14, alignItems: 'center' }} className="pair">
              <PersonLine p={pr.a} sub={pr.a.role || jobLine(pr.a)} />
              <span className="num-face" style={{ fontWeight: 700, fontSize: '1.5rem', color: 'var(--navy)' }}>{percent(pr.score)}</span>
              <div style={{ flex: 1 }}>
                <PersonLine p={pr.b} sub={pr.b.role || jobLine(pr.b)} />
              </div>
            </div>
            <div className="chips">
              {pr.shared.length ? pr.shared.map((t) => <ThemeChip key={t} name={t} />) : <span className="small muted">Overlap sits in their top ten</span>}
            </div>
          </GlassCard>
        ))}
      </div>
    </>
  );
}

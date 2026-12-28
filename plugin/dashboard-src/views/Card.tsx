import { useMemo, type ReactNode } from 'react';
import Link from 'next/link';
import { Check, Plus } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import Avatar from '@/components/Avatar';
import { DomainBar, DomainRing, ThemeBars } from '@/components/viz';
import { Heatmap } from '@/app/(app)/hub/HubView';
import { closestPairs, groupBy, groupDomainMix, percent, personDomainMix, signatureThemes, themeCounts, type Person } from '@/lib/stats';
import { domain } from '@/lib/strengths';
import { applyFilter, scopeText, sortPeople, type CardSpec } from '../lib/cards';
import { sameCard, useBoard } from '../lib/board';
import { useHub } from '../lib/data';

export const isWide = (s: CardSpec) => ['heatmap', 'compare', 'signature'].includes(s.kind);

function Line({ p, children }: { p: Person; children?: ReactNode }) {
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row" style={{ flexWrap: 'nowrap', gap: 12 }}>
        <Avatar name={p.name} ranking={p.ranking} size={44} />
        <div style={{ minWidth: 0 }}>
          <Link href={`/people/${p.id}`} style={{ fontWeight: 700, color: 'var(--navy)', textDecoration: 'none' }}>
            {p.name}
          </Link>
          <div className="small muted">
            {p.role} · {p.team}
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

export function CardBody({ spec }: { spec: CardSpec }) {
  const { people } = useHub();
  const depth = spec.depth ?? 5;
  const group = useMemo(() => applyFilter(people, spec.filter, depth), [people, spec, depth]);
  if (!group.length) return <p className="muted">Nobody in the results matches this right now.</p>;

  switch (spec.kind) {
    case 'domains':
      return (
        <div className="row" style={{ gap: 28, justifyContent: 'center' }}>
          <DomainRing mix={groupDomainMix(group)} size={210} />
          <div style={{ flex: '1 1 220px' }}>
            <DomainBar mix={groupDomainMix(group)} />
          </div>
        </div>
      );
    case 'themes':
      return <ThemeBars counts={themeCounts(group, depth)} total={group.length} limit={spec.limit ?? 8} />;
    case 'gaps': {
      const rare = themeCounts(group, depth).reverse().slice(0, spec.limit ?? 10);
      const none = rare.filter((c) => !c.count);
      const few = rare.filter((c) => c.count);
      const word = depth === 5 ? 'five' : 'ten';
      return (
        <div className="stack" style={{ gap: 16 }}>
          {none.length > 0 && (
            <div className="stack" style={{ gap: 10 }}>
              <span className="label">In nobody’s top {word}</span>
              <div className="chips">{none.map((c) => <ThemeChip key={c.theme} name={c.theme} />)}</div>
            </div>
          )}
          {few.length > 0 && (
            <div className="stack" style={{ gap: 10 }}>
              <span className="label">Held by only a few</span>
              <div className="chips">{few.map((c) => <ThemeChip key={c.theme} name={c.theme} rank={c.count} />)}</div>
            </div>
          )}
          <p className="small muted">A less common theme isn’t a weakness. It shows whose perspective could be worth inviting in.</p>
        </div>
      );
    }
    case 'people': {
      const list = sortPeople(group, spec).slice(0, spec.limit ?? 12);
      return (
        <div className="stack" style={{ gap: 18 }}>
          {list.map((p) => (
            <Line key={p.id} p={p}>
              <div className="chips" style={{ alignItems: 'center' }}>
                {spec.sortDomain && (
                  <strong style={{ color: domain(spec.sortDomain).colour, minWidth: 52 }}>{percent(personDomainMix(p)[spec.sortDomain])}</strong>
                )}
                {(spec.filter?.themes ? p.ranking.slice(0, depth).filter((t) => spec.filter!.themes!.includes(t)) : p.ranking.slice(0, 5)).map((t) => (
                  <ThemeChip key={t} name={t} rank={p.ranking.indexOf(t) + 1} />
                ))}
              </div>
            </Line>
          ))}
          {group.length > list.length && <p className="small muted">And {group.length - list.length} more.</p>}
        </div>
      );
    }
    case 'compare':
      return (
        <div className="stack" style={{ gap: 20 }}>
          {[...groupBy(group, spec.by ?? 'team')].slice(0, spec.limit ?? 20).map(([name, g]) => (
            <div key={name} className="compare-row">
              <div>
                <strong style={{ color: 'var(--navy)' }}>{name}</strong>
                <div className="small muted">{g.length} {g.length === 1 ? 'person' : 'people'}</div>
              </div>
              <DomainBar mix={groupDomainMix(g)} height={20} />
            </div>
          ))}
        </div>
      );
    case 'signature':
      return (
        <div className="stack" style={{ gap: 18 }}>
          {[...groupBy(group, spec.by ?? 'team')].slice(0, spec.limit ?? 20).map(([name, g]) => (
            <div key={name} className="compare-row">
              <strong style={{ color: 'var(--navy)' }}>{name}</strong>
              <div className="chips">{signatureThemes(g, people, depth, 4).map((s) => <ThemeChip key={s.theme} name={s.theme} />)}</div>
            </div>
          ))}
        </div>
      );
    case 'heatmap':
      return <Heatmap groups={groupBy(group, spec.by ?? 'team')} />;
    case 'pairs': {
      const pairs = closestPairs(group, spec.limit ?? 6);
      if (!pairs.length) return <p className="muted">Pairs appear once at least two people match.</p>;
      return (
        <div className="stack" style={{ gap: 20 }}>
          {pairs.map((x) => (
            <div key={`${x.a.id}-${x.b.id}`} className="stack" style={{ gap: 10 }}>
              <div className="row" style={{ gap: 10 }}>
                <Avatar name={x.a.name} ranking={x.a.ranking} size={40} />
                <span style={{ marginLeft: -18, display: 'flex' }}><Avatar name={x.b.name} ranking={x.b.ranking} size={40} /></span>
                <strong style={{ color: 'var(--navy)', flex: 1 }}>{x.a.name} and {x.b.name}</strong>
                <strong style={{ color: 'var(--navy)', fontSize: '1.2rem' }}>{percent(x.score)}</strong>
              </div>
              <div className="chips">{x.shared.map((t) => <ThemeChip key={t} name={t} />)}</div>
            </div>
          ))}
        </div>
      );
    }
  }
}

export default function Card({ spec, actions, canSave }: { spec: CardSpec; actions?: ReactNode; canSave?: boolean }) {
  const { people } = useHub();
  const board = useBoard();
  const n = applyFilter(people, spec.filter, spec.depth ?? 5).length;
  const saved = board.cards.some((c) => sameCard(c.spec, spec));
  return (
    <GlassCard className="pad stack" style={{ alignContent: 'start', height: '100%' }}>
      <div className="spread" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ fontSize: '1.4rem' }}>{spec.title}</h2>
          <p className="small muted" style={{ marginTop: 6 }}>{scopeText(spec, n)}</p>
        </div>
        {actions}
      </div>
      <CardBody spec={spec} />
      {canSave && (
        <button className={`btn ${saved ? 'btn-glass' : 'btn-navy'}`} disabled={saved} onClick={() => board.add(spec)} style={{ justifySelf: 'start', alignSelf: 'end' }}>
          {saved ? <><Check size={18} aria-hidden /> On my dashboard</> : <><Plus size={18} aria-hidden /> Add to my dashboard</>}
        </button>
      )}
    </GlassCard>
  );
}

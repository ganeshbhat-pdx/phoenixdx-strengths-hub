import Link from 'next/link';
import { Mail, CalendarDays, FileText, Pencil, Users, Briefcase, Network, Shapes } from 'lucide-react';
import { mostSimilarTo, personDomainMix, percent, type Person } from '@/lib/stats';
import Bloom, { personPetals } from '@/components/Bloom';
import { DOMAINS, findTheme } from '@/lib/strengths';
import { formatDate } from '@/lib/format';
import GlassCard from '@/components/GlassCard';
import Avatar from '@/components/Avatar';
import ThemeChip from '@/components/ThemeChip';
import { DomainBar, FadeIn } from '@/components/viz';
import { jobLine, missing, missingText, retakeDue, type Result } from '@/lib/cards';
import { RetakeNudge } from '@/components/CardPrompt';
import Changes from '@/components/Changes';
import RankList from './RankList';

export default function PersonView({ p, people, canEdit, mine = false, history = [] }: { p: Person; people: Person[]; canEdit: boolean; mine?: boolean; history?: Result[] }) {
  const mix = personDomainMix(p);
  const boss = p.manager ? people.find((x) => x.email === p.manager) : undefined;
  const similar = mostSimilarTo(p, people, 3);

  return (
    <div className="stack" style={{ gap: 'var(--gap)' }}>
      {canEdit && retakeDue(p.testDate) && <RetakeNudge person={p} mine={mine} />}
      <FadeIn>
        <GlassCard className="pad">
          <div className="spread" style={{ alignItems: 'flex-start' }}>
            <div className="row" style={{ gap: 24, alignItems: 'center' }}>
              <Avatar name={p.name} ranking={p.ranking} photo={p.photo} size={104} />
              <div className="stack" style={{ gap: 8 }}>
                <h1 style={{ fontSize: 'clamp(2rem, 3.6vw, 2.8rem)' }}>{p.name}</h1>
                <div className="row" style={{ gap: '8px 22px', fontWeight: 600, color: 'var(--navy)' }}>
                  <span className="row" style={{ gap: 8 }}>
                    <Briefcase size={20} aria-hidden /> {p.role || 'Role not added yet'}
                  </span>
                  <span className="row" style={{ gap: 8 }}>
                    <Users size={20} aria-hidden /> {p.team || 'Team not added yet'}
                  </span>
                </div>
                {(p.chapter || boss) && (
                  <div className="row" style={{ gap: '8px 22px' }}>
                    {p.chapter && (
                      <span className="row" style={{ gap: 8 }}>
                        <Shapes size={20} aria-hidden /> {p.chapter}
                      </span>
                    )}
                    {boss && (
                      <span className="row" style={{ gap: 8 }}>
                        <Network size={20} aria-hidden /> Reports to <Link href={`/people/${boss.id}`}>{boss.name}</Link>
                      </span>
                    )}
                  </div>
                )}
                <div className="row" style={{ gap: '8px 22px' }}>
                  {p.email && (
                    <a href={`mailto:${p.email}`} className="row" style={{ gap: 8 }}>
                      <Mail size={20} aria-hidden /> {p.email}
                    </a>
                  )}
                  <span className="row muted" style={{ gap: 8 }}>
                    <CalendarDays size={20} aria-hidden /> Tested {formatDate(p.testDate)}
                  </span>
                </div>
              </div>
            </div>
            <div className="row">
              {p.hasReport && (
                <a href={`/api/employees/${p.id}/report`} target="_blank" rel="noopener" className="btn btn-glass">
                  <FileText size={20} aria-hidden /> View report
                </a>
              )}
              {canEdit && (
                <Link href={`/people/${p.id}/edit`} className="btn btn-navy">
                  <Pencil size={18} aria-hidden /> Edit
                </Link>
              )}
            </div>
          </div>
          {canEdit && missing(p).length > 0 && (
            <p style={{ marginTop: 18 }}>
              Still needs {mine ? 'your' : 'their'} {missingText(p)}. <Link href={`/people/${p.id}/edit`}>Add it now</Link>
            </p>
          )}
        </GlassCard>
      </FadeIn>

      <div className="grid-2 wide-left">
        <GlassCard className="pad col">
          <h2>Top five themes</h2>
          <div className="stack" style={{ gap: 14 }}>
            {p.ranking.slice(0, 5).map((t, i) => {
              const th = findTheme(t)!;
              const d = DOMAINS.find((x) => x.id === th.domain)!;
              return (
                <div key={t} className="theme-line">
                  <ThemeChip name={t} rank={i + 1} size="lg" />
                  <div>
                    <p style={{ color: 'var(--navy)', fontWeight: 600, lineHeight: 1.4 }}>{th.blurb}</p>
                    <p className="small" style={{ color: d.colour, fontWeight: 700 }}>
                      {d.name}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="stack foot" style={{ gap: 14, paddingTop: 10 }}>
            <h3>Domain mix</h3>
            <DomainBar mix={mix} />
          </div>
        </GlassCard>
        <GlassCard className="pad stack" style={{ justifyItems: 'center', alignContent: 'start' }}>
          <h2 style={{ justifySelf: 'start' }}>Strengths bloom</h2>
          <Bloom petals={personPetals(p)} label={`${p.name}’s themes`} />
          <p className="small muted">Longer petals sit higher in {p.name.split(' ')[0]}’s ranking. Point to a petal to see its theme.</p>
        </GlassCard>
      </div>

      {history.length > 0 && <Changes now={p} history={history} name={p.name} />}

      {p.ranking.length > 5 && (
        <GlassCard className="pad stack">
          <h2>Full ranking</h2>
          <p className="muted">All {p.ranking.length} themes in the order they came out. Every theme on this list is a talent; the order shows which come most naturally.</p>
          <RankList ranking={p.ranking} />
        </GlassCard>
      )}

      {similar.length > 0 && (
        <GlassCard className="pad stack">
          <div className="spread">
            <h2>Shares the most with</h2>
            <Link href={`/match?for=${p.id}`} className="btn btn-primary">
              Run the match
            </Link>
          </div>
          <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))' }}>
            {similar.map((s) => (
              <Link key={s.b.id} href={`/people/${s.b.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <GlassCard interactive className="pad-sm stack" style={{ gap: 16, height: '100%', background: 'rgba(255,255,255,.7)' }}>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <Avatar name={s.b.name} ranking={s.b.ranking} photo={s.b.photo} size={48} />
                    <div style={{ minWidth: 0 }}>
                      <strong className="clip" style={{ display: 'block', color: 'var(--navy)' }}>
                        {s.b.name}
                      </strong>
                      <p className="small muted clip">{jobLine(s.b)}</p>
                    </div>
                    <span className="num-face" style={{ marginLeft: 'auto', fontWeight: 700, color: 'var(--navy)', fontSize: '1.3rem' }}>{percent(s.score)}</span>
                  </div>
                  <div className="chips">
                    {s.shared.length ? s.shared.map((t) => <ThemeChip key={t} name={t} />) : <span className="small muted">Similar top ten</span>}
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

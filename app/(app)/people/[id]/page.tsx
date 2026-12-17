import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Mail, CalendarDays, FileText, Pencil, Users, Briefcase } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getEmployee } from '@/lib/db';
import { listPeople } from '@/lib/people';
import { mostSimilarTo, personDomainMix, percent } from '@/lib/stats';
import { DOMAINS, findTheme } from '@/lib/strengths';
import { formatDate } from '@/lib/format';
import GlassCard from '@/components/GlassCard';
import Avatar from '@/components/Avatar';
import ThemeChip from '@/components/ThemeChip';
import { DomainRing, DomainBar, FadeIn } from '@/components/viz';
import RankList from './RankList';

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const row = await getEmployee(Number((await params).id));
  if (!row) notFound();
  const people = (await listPeople());
  const p = people.find((x) => x.id === row.id)!;
  const canEdit = row.user_id === user.id || user.isAdmin;
  const mix = personDomainMix(p);
  const similar = mostSimilarTo(p, people, 4);

  return (
    <div className="stack" style={{ gap: 28 }}>
      <FadeIn>
        <GlassCard className="pad">
          <div className="spread" style={{ alignItems: 'flex-start' }}>
            <div className="row" style={{ gap: 24, alignItems: 'center' }}>
              <Avatar name={p.name} ranking={p.ranking} size={104} />
              <div className="stack" style={{ gap: 8 }}>
                <h1 style={{ fontSize: 'clamp(2rem, 3.6vw, 2.8rem)' }}>{p.name}</h1>
                <div className="row" style={{ gap: '8px 22px', fontWeight: 600, color: 'var(--navy)' }}>
                  <span className="row" style={{ gap: 8 }}>
                    <Briefcase size={20} aria-hidden /> {p.role}
                  </span>
                  <span className="row" style={{ gap: 8 }}>
                    <Users size={20} aria-hidden /> {p.team}
                  </span>
                </div>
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
        </GlassCard>
      </FadeIn>

      <div className="grid-2" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
        <GlassCard className="pad stack">
          <h2>Top five themes</h2>
          <div className="stack" style={{ gap: 14 }}>
            {p.ranking.slice(0, 5).map((t, i) => {
              const th = findTheme(t)!;
              const d = DOMAINS.find((x) => x.id === th.domain)!;
              return (
                <div key={t} className="row" style={{ flexWrap: 'nowrap', gap: 16, alignItems: 'flex-start' }}>
                  <ThemeChip name={t} rank={i + 1} size="lg" />
                  <div>
                    <p style={{ color: 'var(--navy)', fontWeight: 600 }}>{th.blurb}</p>
                    <p className="small" style={{ color: d.colour, fontWeight: 700 }}>
                      {d.name}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
        <GlassCard className="pad stack" style={{ justifyItems: 'center', alignContent: 'start' }}>
          <h2 style={{ justifySelf: 'start' }}>Domain mix</h2>
          <DomainRing mix={mix} size={230} />
          <div style={{ width: '100%' }}>
            <DomainBar mix={mix} />
          </div>
        </GlassCard>
      </div>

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
          <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
            {similar.map((s) => (
              <Link key={s.b.id} href={`/people/${s.b.id}`} style={{ textDecoration: 'none' }}>
                <GlassCard interactive className="pad-sm stack" style={{ gap: 12, background: 'rgba(255,255,255,.7)' }}>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <Avatar name={s.b.name} ranking={s.b.ranking} size={48} />
                    <div>
                      <strong style={{ color: 'var(--navy)' }}>{s.b.name}</strong>
                      <p className="small muted">{s.b.role}</p>
                    </div>
                    <span style={{ marginLeft: 'auto', fontWeight: 800, color: 'var(--navy)', fontSize: '1.2rem' }}>{percent(s.score)}</span>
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

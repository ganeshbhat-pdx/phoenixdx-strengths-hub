import Link from 'next/link';
import { ArrowRight, Upload } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getEmployeeForUser } from '@/lib/db';
import { listPeople } from '@/lib/people';
import { groupBy, groupDomainMix, themeCounts, percent } from '@/lib/stats';
import { THEMES } from '@/lib/strengths';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import { DomainRing, ThemeBars, DomainBar, DomainLegend, FadeIn } from '@/components/viz';
import EmptyState from '@/components/EmptyState';

export default async function Home() {
  const user = await requireUser();
  const people = (await listPeople());
  const mine = await getEmployeeForUser(user.id);
  const myPerson = mine ? people.find((p) => p.id === mine.id) : undefined;
  const counts = themeCounts(people);
  const teams = groupBy(people, 'team');
  const present = counts.filter((c) => c.count > 0).length;
  const mix = groupDomainMix(people);
  const first = user.name.split(' ')[0];

  return (
    <div className="stack" style={{ gap: 32 }}>
      <FadeIn>
        <section className="stack" style={{ gap: 14, padding: '12px 4px 8px' }}>
          <span className="eyebrow">PhoenixDX Strengths Hub</span>
          <h1>
            Hello {first}. Here’s how
            <br />
            our talents fit together.
          </h1>
          <p className="lede">
            Every theme brings something different. This hub shows where our CliftonStrengths sit across the company, so we can
            team up, learn from each other and play to what we each do best.
          </p>
        </section>
      </FadeIn>

      {!myPerson && (
        <FadeIn delay={0.1}>
          <GlassCard className="pad" style={{ background: 'linear-gradient(120deg, rgba(255,255,255,.85), rgba(238,248,255,.75))' }}>
            <div className="spread">
              <div className="stack" style={{ gap: 6 }}>
                <h2>Add your strengths</h2>
                <p>Upload your CliftonStrengths PDF and you’ll appear in the directory, the hub and the constellation.</p>
              </div>
              <Link href="/directory/new" className="btn btn-primary btn-lg">
                <Upload size={22} aria-hidden /> Add my results
              </Link>
            </div>
          </GlassCard>
        </FadeIn>
      )}

      {people.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <FadeIn delay={0.15}>
            <div className="grid-4">
              <GlassCard className="pad-sm stat">
                <span className="num">{people.length}</span>
                <span className="lbl">{people.length === 1 ? 'person has' : 'people have'} added results</span>
              </GlassCard>
              <GlassCard className="pad-sm stat">
                <span className="num">{teams.size}</span>
                <span className="lbl">{teams.size === 1 ? 'team' : 'teams'} represented</span>
              </GlassCard>
              <GlassCard className="pad-sm stat">
                <span className="num">
                  {present}
                  <span style={{ fontSize: '1.2rem', color: 'var(--slate-soft)' }}> / 34</span>
                </span>
                <span className="lbl">themes appear in someone’s top five</span>
              </GlassCard>
              <GlassCard className="pad-sm stat">
                <span className="num" style={{ fontSize: '1.6rem', lineHeight: 1.2 }}>
                  {counts[0].theme}
                </span>
                <span className="lbl">most common top-five theme ({percent(counts[0].share)} of people)</span>
              </GlassCard>
            </div>
          </FadeIn>

          <div className="grid-2">
            <GlassCard className="pad stack">
              <div className="spread">
                <h2>Our domain balance</h2>
                <Link href="/hub?view=company" className="btn btn-glass">
                  Explore <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
              <div className="row" style={{ gap: 32, alignItems: 'center' }}>
                <DomainRing mix={mix} />
                <div style={{ flex: 1, minWidth: 220 }}>
                  <DomainBar mix={mix} />
                </div>
              </div>
              <p className="small muted">
                Weighted by where themes sit in each person’s top ten. A balanced mix means the company has every way of working
                covered.
              </p>
            </GlassCard>
            <GlassCard className="pad stack">
              <div className="spread">
                <h2>Most common top-five themes</h2>
                <Link href="/hub" className="btn btn-glass">
                  Open hub <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
              <ThemeBars counts={counts} total={people.length} limit={8} />
            </GlassCard>
          </div>

          {myPerson && (
            <GlassCard className="pad stack">
              <div className="spread">
                <h2>Your top five</h2>
                <div className="row">
                  <Link href={`/people/${myPerson.id}`} className="btn btn-glass">
                    My profile
                  </Link>
                  <Link href="/match" className="btn btn-primary">
                    Find my closest match
                  </Link>
                </div>
              </div>
              <div className="chips">
                {myPerson.ranking.slice(0, 5).map((t, i) => (
                  <ThemeChip key={t} name={t} rank={i + 1} size="lg" />
                ))}
              </div>
            </GlassCard>
          )}
        </>
      )}

      <GlassCard className="pad stack">
        <h2>The four domains</h2>
        <p>
          Gallup groups the 34 themes into four domains. No domain or theme is better than another: they describe different ways
          people contribute.
        </p>
        <DomainLegend />
        <div className="chips" style={{ marginTop: 8 }}>
          {THEMES.map((t) => (
            <ThemeChip key={t.name} name={t.name} />
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

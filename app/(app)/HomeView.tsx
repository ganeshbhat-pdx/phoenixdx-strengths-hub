import Link from 'next/link';
import { ArrowRight, Sparkles, Upload, UserCheck } from 'lucide-react';
import { groupBy, groupDomainMix, themeCounts, percent, type Person } from '@/lib/stats';
import Sphere from '@/components/Sphere';
import Cells from '@/components/Cells';
import styles from './home.module.css';
import { THEMES } from '@/lib/strengths';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import { DomainRing, ThemeBars, DomainBar, DomainLegend, FadeIn } from '@/components/viz';
import CardPrompt from '@/components/CardPrompt';
import { AssessmentLink } from '@/components/GetStarted';
import { cardWaitingFor } from '@/lib/cards';
import EmptyState from '@/components/EmptyState';

export default function HomeView({ userName, email, people, myId }: { userName: string; email: string; people: Person[]; myId: number | null }) {
  const myPerson = people.find((p) => p.id === myId);
  const waiting = myPerson ? null : cardWaitingFor(email, people);
  const counts = themeCounts(people);
  const teams = groupBy(people, 'team');
  const present = counts.filter((c) => c.count > 0).length;
  const mix = groupDomainMix(people);
  const first = userName.split(' ')[0];

  return (
    <div className="stack" style={{ gap: 'var(--gap)' }}>
      <FadeIn>
        <section className={styles.hero}>
          <Cells tone="dark" count={8} size={1.25} seed={7} className={styles.cells} />
          <div className={styles.copy}>
            <h1>
              Hello {first}. Here’s how our talents fit together.
            </h1>
            <p>
              Every theme brings something different. See where our CliftonStrengths sit across the company, so we can team up,
              learn from each other and play to what we each do best.
            </p>
            <div className="row">
              {myPerson ? (
                <Link href="/match" className="btn btn-primary">
                  <Sparkles size={22} aria-hidden /> Find my closest match
                </Link>
              ) : waiting ? (
                <Link href={`/people/${waiting.id}`} className="btn btn-primary">
                  <UserCheck size={22} aria-hidden /> See my card
                </Link>
              ) : (
                <Link href="/directory/new" className="btn btn-primary">
                  <Upload size={22} aria-hidden /> Add my results
                </Link>
              )}
              <Link href="/constellation" className={`btn ${styles.ghost}`}>
                Explore the constellation
              </Link>
            </div>
          </div>
          <Sphere people={people} myId={myId} />
        </section>
      </FadeIn>

      <CardPrompt people={people} myId={myId} email={email} />
      {!myPerson && !waiting && (
        <GlassCard className="pad-sm">
          <div className="spread">
            <div className="stack" style={{ gap: 4, flex: '1 1 380px' }}>
              <h3>New here?</h3>
              <p>Take the CliftonStrengths assessment first, then come back and add your report. You’ll need an access code, which HR can give you.</p>
            </div>
            <AssessmentLink />
          </div>
        </GlassCard>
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
                <span className="num">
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
                <h2>Most common themes</h2>
                <Link href="/hub" className="btn btn-glass">
                  Open hub <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
              <ThemeBars counts={counts} total={people.length} limit={7} />
              <p className="small muted">Counted in each person’s top five.</p>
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
        <div className="chips" style={{ marginTop: 12 }}>
          {THEMES.map((t) => (
            <ThemeChip key={t.name} name={t.name} />
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

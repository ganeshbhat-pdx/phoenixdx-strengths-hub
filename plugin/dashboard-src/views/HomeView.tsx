// The website's home page, with the sign-in greeting and upload replaced by asking Claude and the Drive folder.
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { groupBy, groupDomainMix, themeCounts, percent } from '@/lib/stats';
import { THEMES } from '@/lib/strengths';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import { DomainRing, ThemeBars, DomainBar, DomainLegend, FadeIn } from '@/components/viz';
import { useHub } from '../lib/data';
import { useRoute } from '../shims/router';
import { AskStage } from './AskView';

export default function HomeView() {
  const { people } = useHub();
  const { go } = useRoute();
  const [q, setQ] = useState('');
  const counts = themeCounts(people);
  const teams = groupBy(people, 'team');
  const mix = groupDomainMix(people);
  const stats: [string, string, string?][] = [
    [String(people.length), `${people.length === 1 ? 'person has' : 'people have'} added results`],
    [String(teams.size), `${teams.size === 1 ? 'team' : 'teams'} represented`],
    [String(counts.filter((c) => c.count > 0).length), 'themes appear in someone’s top five', ' / 34'],
  ];
  return (
    <div className="stack" style={{ gap: 32 }}>
      <FadeIn>
        <section className="stack" style={{ gap: 14, padding: '12px 4px 8px' }}>
          <span className="eyebrow">PhoenixDX Strengths Hub</span>
          <h1>Here’s how our<br />talents fit together.</h1>
          <p className="lede">Every theme brings something different. This hub shows where our CliftonStrengths sit across the company, so we can team up, learn from each other and play to what we each do best.</p>
        </section>
      </FadeIn>
      <FadeIn delay={0.1}>
        <AskStage title="Ask a question, get a dashboard" q={q} setQ={setQ} onAsk={(x) => x.trim() && go(`/ask?q=${encodeURIComponent(x.trim())}`)} />
      </FadeIn>
      <FadeIn delay={0.15}>
        <div className="grid-4">
          {stats.map(([n, l, of]) => (
            <GlassCard key={l} className="pad-sm stat">
              <span className="num">{n}{of && <span style={{ fontSize: '1.2rem', color: 'var(--slate-soft)' }}>{of}</span>}</span>
              <span className="lbl">{l}</span>
            </GlassCard>
          ))}
          <GlassCard className="pad-sm stat">
            <span className="num" style={{ fontSize: '1.6rem', lineHeight: 1.2 }}>{counts[0].theme}</span>
            <span className="lbl">most common top-five theme ({percent(counts[0].share)} of people)</span>
          </GlassCard>
        </div>
      </FadeIn>
      <div className="grid-2">
        <GlassCard className="pad stack">
          <div className="spread">
            <h2>Our domain balance</h2>
            <Link href="/hub?view=company" className="btn btn-glass">Explore <ArrowRight size={18} aria-hidden /></Link>
          </div>
          <div className="row" style={{ gap: 32 }}>
            <DomainRing mix={mix} />
            <div style={{ flex: 1, minWidth: 220 }}><DomainBar mix={mix} /></div>
          </div>
          <p className="small muted">Weighted by where themes sit in each person’s top ten. A balanced mix means the company has every way of working covered.</p>
        </GlassCard>
        <GlassCard className="pad stack">
          <div className="spread">
            <h2>Most common top-five themes</h2>
            <Link href="/hub" className="btn btn-glass">Open hub <ArrowRight size={18} aria-hidden /></Link>
          </div>
          <ThemeBars counts={counts} total={people.length} limit={8} />
        </GlassCard>
      </div>
      <GlassCard className="pad stack">
        <h2>The four domains</h2>
        <p>Gallup groups the 34 themes into four domains. No domain or theme is better than another: they describe different ways people contribute.</p>
        <DomainLegend />
        <div className="chips" style={{ marginTop: 8 }}>{THEMES.map((t) => <ThemeChip key={t.name} name={t.name} />)}</div>
      </GlassCard>
    </div>
  );
}

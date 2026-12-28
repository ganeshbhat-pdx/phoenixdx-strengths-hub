'use client';
import { motion } from 'motion/react';
import Link from 'next/link';
import { DOMAINS, findTheme, domain as getDomain, type DomainId } from '@/lib/strengths';
import { percent, type DomainMix, type ThemeCount } from '@/lib/stats';

const EASE = [0.22, 1, 0.36, 1] as const;

/** A single stacked bar showing how the four domains share a group's top themes. */
export function DomainBar({ mix, height = 18, showLabels = true }: { mix: DomainMix; height?: number; showLabels?: boolean }) {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div
        role="img"
        aria-label={DOMAINS.map((d) => `${d.name} ${percent(mix[d.id])}`).join(', ')}
        style={{ display: 'flex', height, borderRadius: 999, overflow: 'hidden', background: 'rgba(5,19,39,.06)', gap: 2 }}
      >
        {DOMAINS.map((d, i) => (
          <motion.div
            key={d.id}
            initial={{ width: 0 }}
            whileInView={{ width: `${mix[d.id] * 100}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: i * 0.08, ease: EASE }}
            style={{ background: `linear-gradient(180deg, ${d.colour}cc, ${d.colour})`, height: '100%' }}
          />
        ))}
      </div>
      {showLabels && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(max(min(150px, 100%), 34%), 1fr))', gap: '8px 18px' }}>
          {DOMAINS.map((d) => (
            <span key={d.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--navy)', whiteSpace: 'nowrap' }}>
              <span style={{ flex: 'none', width: 14, height: 14, borderRadius: 4, background: d.colour }} />
              {d.short} <span className="muted">{percent(mix[d.id])}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Donut of the four domains, with the leading domain written in the middle. */
export function DomainRing({ mix, size = 220, label }: { mix: DomainMix; size?: number; label?: string }) {
  const r = size / 2 - 16;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const lead = (Object.keys(mix) as DomainId[]).reduce((a, b) => (mix[b] > mix[a] ? b : a));
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={DOMAINS.map((d) => `${d.name} ${percent(mix[d.id])}`).join(', ')}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(5,19,39,.07)" strokeWidth={22} />
        {DOMAINS.map((d, i) => {
          const len = mix[d.id] * c;
          const gap = mix[d.id] > 0.02 ? 4 : 0;
          const el = (
            <motion.circle
              key={d.id}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.colour}
              strokeWidth={22}
              strokeLinecap="round"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              strokeDashoffset={-offset}
              initial={{ strokeDasharray: `0 ${c}` }}
              animate={{ strokeDasharray: `${Math.max(len - gap, 0)} ${c}` }}
              transition={{ duration: 1.2, delay: 0.2 + i * 0.12, ease: EASE }}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 40 }}>
        <div>
          <div className="small muted" style={{ fontWeight: 600 }}>
            {label ?? 'Leads with'}
          </div>
          <div style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: size > 180 ? '1.4rem' : '1rem', color: getDomain(lead).colour, lineHeight: 1.15 }}>
            {getDomain(lead).name}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Horizontal bars for how many people hold each theme in their top five. */
export function ThemeBars({ counts, total, limit = 10, linkThemes = true }: { counts: ThemeCount[]; total: number; limit?: number; linkThemes?: boolean }) {
  const rows = counts.filter((c) => c.count > 0).slice(0, limit);
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) return <p className="muted">No themes yet.</p>;
  return (
    <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 14 }}>
      {rows.map((r, i) => {
        const t = findTheme(r.theme)!;
        const label = (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontWeight: 700, color: 'var(--navy)' }}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: t.colour, boxShadow: `0 0 0 4px ${t.colour}22` }} />
            {r.theme}
          </span>
        );
        return (
          <li key={r.theme} style={{ display: 'grid', gridTemplateColumns: 'minmax(130px, 210px) minmax(0, 1fr) auto', gap: 14, alignItems: 'center' }}>
            {linkThemes ? (
              <Link href={`/hub?view=theme&theme=${encodeURIComponent(r.theme)}`} style={{ textDecoration: 'none' }}>
                {label}
              </Link>
            ) : (
              label
            )}
            <div className="bar-track" style={{ height: 16 }}>
              <motion.div
                className="bar-fill"
                initial={{ width: 0 }}
                whileInView={{ width: `${(r.count / max) * 100}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: i * 0.05, ease: EASE }}
                style={{ background: `linear-gradient(90deg, ${t.colour}bb, ${t.colour})` }}
              />
            </div>
            <span className="num-face" style={{ fontWeight: 600, color: 'var(--navy)', minWidth: 74, textAlign: 'right' }}>
              {r.count} <span className="muted small">of {total}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Small legend of the four domains with what each one means. */
export function DomainLegend() {
  return (
    <div className="grid-4">
      {DOMAINS.map((d) => (
        <div key={d.id} style={{ display: 'grid', gap: 6, alignContent: 'start' }}>
          <span style={{ display: 'inline-flex', gap: 10, alignItems: 'center', fontWeight: 800, color: 'var(--navy)' }}>
            <span style={{ width: 14, height: 14, borderRadius: 4, background: d.colour }} />
            {d.name}
          </span>
          <span className="small muted">{d.blurb}</span>
        </div>
      ))}
    </div>
  );
}

export function FadeIn({ children, delay = 0, y = 18 }: { children: React.ReactNode; delay?: number; y?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

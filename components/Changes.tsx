'use client';
import { useState } from 'react';
import { motion } from 'motion/react';
import { findTheme } from '@/lib/strengths';
import type { Result } from '@/lib/cards';
import { formatDate } from '@/lib/format';
import GlassCard from './GlassCard';
import ThemeChip from './ThemeChip';
import s from './changes.module.css';

const ROW = 52;
const EASE = [0.22, 1, 0.36, 1] as const;

/** Then and now: how someone's top ten moved between two assessments. */
export default function Changes({ now, history, name }: { now: Result; history: Result[]; name: string }) {
  const [at, setAt] = useState(0);
  const [on, setOn] = useState<string | null>(null);
  const then = history[at] ?? history[0];
  if (!then) return null;
  const n = Math.min(10, now.ranking.length, then.ranking.length);
  const [a, b] = [then.ranking.slice(0, n), now.ranking.slice(0, n)];
  const top = (r: string[]) => r.slice(0, 5);
  const joined = top(now.ranking).filter((t) => !top(then.ranking).includes(t));
  const gone = top(then.ranking).filter((t) => !top(now.ranking).includes(t));
  const kept = top(now.ranking).filter((t) => top(then.ranking).includes(t));
  const h = n * ROW;
  const label = (list: string[], side: 'then' | 'now') => (
    <ol className={s.list} data-side={side}>
      {list.map((t, i) => (
        <li key={t} style={{ height: ROW, opacity: on && on !== t ? 0.35 : 1 }} onPointerEnter={() => setOn(t)} onPointerLeave={() => setOn(null)}>
          <ThemeChip name={t} rank={i + 1} />
        </li>
      ))}
    </ol>
  );
  return (
    <GlassCard className="pad stack">
      <div className="spread">
        <div className="stack" style={{ gap: 6 }}>
          <h2>Then and now</h2>
          <p className="muted">How the order has moved between assessments. Only {name.split(' ')[0]} and admins can see this.</p>
        </div>
        <label className="field" style={{ minWidth: 260 }}>
          <span>Compare with</span>
          <select className="select" value={at} onChange={(e) => setAt(Number(e.target.value))}>
            {history.map((r, i) => (
              <option key={i} value={i}>
                {formatDate(r.testDate)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={s.sum}>
        {[
          ['New in the top five', joined],
          ['Still in the top five', kept],
          ['Moved out of the top five', gone],
        ].map(([title, list]) => (
          <div key={title as string} className="stack" style={{ gap: 10 }}>
            <span className="label">{title as string}</span>
            <div className="chips">{(list as string[]).length ? (list as string[]).map((t) => <ThemeChip key={t} name={t} />) : <span className="muted">None</span>}</div>
          </div>
        ))}
      </div>
      <div className={s.heads}>
        <strong>{formatDate(then.testDate)}</strong>
        <strong>{formatDate(now.testDate)}</strong>
      </div>
      <div className={s.chart} key={at}>
        {label(a, 'then')}
        <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" style={{ height: h }} aria-hidden>
          {a.map((t, i) => {
            const j = b.indexOf(t);
            const y = (k: number) => k * ROW + ROW / 2;
            const c = findTheme(t)?.colour;
            const end = j < 0 ? 40 : 100;
            const to = j < 0 ? h + 20 : y(j);
            return (
              <motion.path
                key={t}
                d={`M0 ${y(i)} C ${end * 0.45} ${y(i)}, ${end * 0.55} ${to}, ${end} ${to}`}
                fill="none"
                stroke={c}
                strokeWidth={on === t ? 7 : 4}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1, opacity: on && on !== t ? 0.12 : j < 0 ? 0.3 : 0.85 }}
                transition={{ pathLength: { duration: 0.9, delay: i * 0.05, ease: EASE }, opacity: { duration: 0.2 } }}
              />
            );
          })}
        </svg>
        {label(b, 'now')}
      </div>
      <p className="small muted">Lines that fade out left the top {n === 10 ? 'ten' : 'five'}. A different order doesn’t mean a talent is lost: results often shift a little with new roles and experience.</p>
    </GlassCard>
  );
}

'use client';
import { useState } from 'react';
import { motion } from 'motion/react';
import { THEMES, findTheme } from '@/lib/strengths';
import type { Person } from '@/lib/stats';

const EASE = [0.22, 1, 0.36, 1] as const;
const INNER = 34;
const OUTER = 156;

export interface Petal {
  value: number; // 0 to 1, how long the petal is
  note: string; // shown in the middle when pointed at
}
export type Petals = Map<string, Petal>;

/** Petals for one person: the higher a theme sits in their ranking, the longer it is. */
export function personPetals(p: Person): Petals {
  return new Map(p.ranking.map((t, i) => [t, { value: i < 5 ? 1 - i * 0.05 : Math.max(0.06, 0.66 - ((i - 5) / 29) * 0.6), note: `Ranked ${i + 1}` }]));
}

/** All 34 themes as petals around a circle, coloured by theme and grouped by domain. */
export default function Bloom({ petals, label, size = 320 }: { petals: Petals; label: string; size?: number }) {
  const [on, setOn] = useState<string | null>(null);
  const step = 360 / THEMES.length;
  const w = 13;
  return (
    <div style={{ position: 'relative', width: `min(${size}px, 100%)`, aspectRatio: '1' }}>
      <svg viewBox="-160 -160 320 320" width="100%" height="100%" role="img" aria-label={label} onPointerLeave={() => setOn(null)}>
        {[0.33, 0.66, 1].map((f) => (
          <circle key={f} r={INNER + (OUTER - INNER) * f} fill="none" stroke="rgba(5,19,39,.09)" strokeDasharray="1 6" strokeLinecap="round" />
        ))}
        {THEMES.map((t, i) => {
          const v = petals.get(t.name)?.value ?? 0;
          const len = v * (OUTER - INNER);
          const y0 = -INNER;
          const y1 = -INNER - len;
          return (
            <g key={t.name} transform={`rotate(${i * step})`} onPointerEnter={() => setOn(t.name)}>
              {v > 0 ? (
                <motion.path
                  key={`${label}-${t.name}`}
                  d={`M0,${y0} C${-w * 0.7},${y0 - len * 0.35} ${-w},${y1 + Math.min(12, len * 0.4)} 0,${y1} C${w},${y1 + Math.min(12, len * 0.4)} ${w * 0.7},${y0 - len * 0.35} 0,${y0}Z`}
                  fill={t.colour}
                  stroke={t.colour}
                  strokeWidth={3}
                  strokeLinejoin="round"
                  style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: on && on !== t.name ? 0.35 : 0.92 }}
                  transition={{ scale: { duration: 1, delay: i * 0.018, ease: EASE }, opacity: { duration: 0.25 } }}
                />
              ) : (
                <circle cy={y0 - 4} r={2} fill="rgba(5,19,39,.2)" />
              )}
              {/* A generous, invisible pointer target for each spoke */}
              <path d={`M0,${-INNER + 8} L-13,${-OUTER - 6} L13,${-OUTER - 6}Z`} fill="transparent" />
            </g>
          );
        })}
      </svg>
      {on && (
        <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none', textAlign: 'center', background: 'rgba(255,255,255,.95)', borderRadius: 16, padding: '6px 12px', whiteSpace: 'nowrap', boxShadow: '0 8px 24px -10px rgba(5,19,39,.4)' }}>
          <strong style={{ color: 'var(--navy)', display: 'block', lineHeight: 1.25 }}>
            <span style={{ display: 'inline-block', width: 11, height: 11, borderRadius: '50%', background: findTheme(on)!.colour, marginRight: 6 }} />
            {on}
          </strong>
          <span className="small">{petals.get(on)?.note ?? 'Not in the report'}</span>
        </div>
      )}
    </div>
  );
}

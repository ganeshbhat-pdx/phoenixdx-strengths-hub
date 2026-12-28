'use client';
import { useState } from 'react';
import { motion } from 'motion/react';
import { DOMAINS } from '@/lib/strengths';
import { groupDomainMix, percent, themeCounts, type Person } from '@/lib/stats';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import Bloom, { type Petals } from '@/components/Bloom';
import styles from './duel.module.css';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Two groups side by side: what they share, and what each one adds. */
export default function TeamDuel({ groups, word }: { groups: Map<string, Person[]>; word: string }) {
  const names = [...groups.keys()];
  const [pick, setPick] = useState<[string, string]>([names[0], names[1]]);
  if (names.length < 2) return null;
  const a = groups.has(pick[0]) ? pick[0] : names[0];
  const b = groups.has(pick[1]) ? pick[1] : names[1];
  const [ga, gb] = [groups.get(a)!, groups.get(b)!];
  const [ca, cb] = [ga, gb].map((g) => new Map(themeCounts(g).map((c) => [c.theme, c])));
  const top = Math.max(...[...ca.values(), ...cb.values()].map((c) => c.share));
  const petals = (c: typeof ca, n: number): Petals =>
    new Map([...c.values()].map((x) => [x.theme, { value: x.count ? 0.3 + (x.share / top) * 0.7 : 0, note: `${x.count} of ${n} in top five` }]));
  const rows = [...ca.values()].map((x) => ({ theme: x.theme, a: x.share, b: cb.get(x.theme)!.share }));
  const both = rows.filter((r) => r.a && r.b).sort((x, y) => Math.min(y.a, y.b) - Math.min(x.a, x.b) || y.a + y.b - x.a - x.b).slice(0, 5);
  const adds = (f: 'a' | 'b', g: 'a' | 'b') => rows.filter((r) => r[f] > r[g] && !both.includes(r)).sort((x, y) => y[f] - y[g] - (x[f] - x[g])).slice(0, 4);
  const [ma, mb] = [groupDomainMix(ga), groupDomainMix(gb)];

  const side = (i: 0 | 1, name: string, people: Person[], c: typeof ca, extra: typeof rows) => (
    <div className={styles.side}>
      <label className="field" style={{ width: '100%' }}>
        <span>{i === 0 ? `First ${word}` : `Second ${word}`}</span>
        <select className="select" value={name} onChange={(e) => setPick(i === 0 ? [e.target.value, b] : [a, e.target.value])}>
          {names.map((n) => (
            <option key={n} disabled={n === (i === 0 ? b : a)}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <Bloom petals={petals(c, people.length)} label={`${name}: themes in top fives`} size={400} />
      <div className={styles.adds}>
        <span className="label">{name} adds</span>
        <div className="chips" style={{ justifyContent: 'center' }}>
          {extra.map((r) => (
            <ThemeChip key={r.theme} name={r.theme} />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <GlassCard className="pad stack">
      <div className="stack" style={{ gap: 6 }}>
        <h2>Two {word}s, side by side</h2>
        <p className="muted">Each petal is a theme. Longer petals mean more of the {word} hold it in their top five.</p>
      </div>
      <div className={styles.duel}>
        {side(0, a, ga, ca, adds('a', 'b'))}
        <div className={styles.middle}>
          <span className="label">Domain mix</span>
          {DOMAINS.map((d) => (
            <div key={d.id} className={styles.dom}>
              <span className={styles.domName}>{d.name}</span>
              <div className={styles.wings}>
                <strong>{percent(ma[d.id])}</strong>
                <span className={styles.wing} style={{ justifyContent: 'flex-end' }}>
                  <motion.i animate={{ width: `${Math.min(100, ma[d.id] * 170)}%` }} initial={{ width: 0 }} transition={{ duration: 0.9, ease: EASE }} style={{ background: d.colour, borderRadius: '99px 0 0 99px' }} />
                </span>
                <span className={styles.wing}>
                  <motion.i animate={{ width: `${Math.min(100, mb[d.id] * 170)}%` }} initial={{ width: 0 }} transition={{ duration: 0.9, ease: EASE }} style={{ background: d.colour, borderRadius: '0 99px 99px 0' }} />
                </span>
                <strong>{percent(mb[d.id])}</strong>
              </div>
            </div>
          ))}
          <span className="label" style={{ marginTop: 10 }}>
            Both bring
          </span>
          <div className="chips" style={{ justifyContent: 'center' }}>
            {both.length ? both.map((r) => <ThemeChip key={r.theme} name={r.theme} />) : <span className="muted">No top-five themes in common yet.</span>}
          </div>
        </div>
        {side(1, b, gb, cb, adds('b', 'a'))}
      </div>
    </GlassCard>
  );
}

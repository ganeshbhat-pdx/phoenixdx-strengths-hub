'use client';
import { motion } from 'motion/react';
import { findTheme } from '@/lib/strengths';

export default function RankList({ ranking }: { ranking: string[] }) {
  return (
    <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))', gap: 12 }}>
      {ranking.map((name, i) => {
        const t = findTheme(name)!;
        const strength = 1 - i / Math.max(ranking.length, 1);
        return (
          <motion.li
            key={name}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.015, duration: 0.4 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              borderRadius: 16,
              background: `color-mix(in srgb, ${t.colour} ${Math.round(6 + strength * 16)}%, white)`,
              border: `1px solid color-mix(in srgb, ${t.colour} 25%, white)`,
              color: 'var(--navy)',
              fontWeight: 600,
            }}
          >
            <span style={{ width: 26, textAlign: 'right', fontFamily: 'var(--display)', fontWeight: 600, color: 'var(--slate-soft)' }}>{i + 1}</span>
            <span style={{ width: 14, height: 14, borderRadius: '50%', background: t.colour, flex: 'none' }} />
            {name}
          </motion.li>
        );
      })}
    </ol>
  );
}

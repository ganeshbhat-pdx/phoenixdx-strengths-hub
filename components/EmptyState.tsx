'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import { THEMES } from '@/lib/strengths';
import GlassCard from './GlassCard';

/** Shown while nobody has added results yet. */
export default function EmptyState({ title = 'The hub is ready and waiting', body }: { title?: string; body?: string }) {
  return (
    <GlassCard className="pad" style={{ textAlign: 'center', padding: '56px 32px' }}>
      <div style={{ position: 'relative', height: 120, margin: '0 auto 24px', width: 'min(520px, 100%)' }} aria-hidden>
        {THEMES.filter((_, i) => i % 3 === 0).map((t, i, arr) => {
          const x = (i / (arr.length - 1)) * 100;
          return (
            <motion.span
              key={t.name}
              style={{
                position: 'absolute',
                left: `calc(${x}% - 14px)`,
                top: 46,
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,.8), transparent 40%), ${t.colour}`,
                boxShadow: `0 8px 20px -6px ${t.colour}`,
              }}
              animate={{ y: [0, -22, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
            />
          );
        })}
      </div>
      <h2>{title}</h2>
      <p className="lede" style={{ margin: '12px auto 24px' }}>
        {body ?? 'As colleagues add their CliftonStrengths, the charts, groupings and constellation fill in by themselves.'}
      </p>
      <Link href="/directory/new" className="btn btn-primary btn-lg">
        Add the first results
      </Link>
    </GlassCard>
  );
}

'use client';
import { motion, useReducedMotion } from 'motion/react';
import { THEMES } from '@/lib/strengths';

// Deterministic pseudo-random so server and client agree.
function rand(i: number, salt: number) {
  const x = Math.sin(i * 9301 + salt * 49297) * 233280;
  return x - Math.floor(x);
}

/** The 34 theme colours as softly floating glass orbs. */
export default function FloatingOrbs() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {THEMES.map((t, i) => {
        const size = 14 + rand(i, 1) * 46;
        const left = rand(i, 2) * 100;
        const top = rand(i, 3) * 100;
        const dur = 14 + rand(i, 4) * 16;
        return (
          <motion.span
            key={t.name}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={
              reduce
                ? { opacity: 0.7, scale: 1 }
                : { opacity: [0, 0.85, 0.85], scale: 1, x: [0, rand(i, 5) * 60 - 30, 0], y: [0, rand(i, 6) * -80 - 20, 0] }
            }
            transition={{
              opacity: { duration: 1.6, delay: i * 0.04 },
              scale: { duration: 1.6, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] },
              x: { duration: dur, repeat: Infinity, ease: 'easeInOut' },
              y: { duration: dur * 1.2, repeat: Infinity, ease: 'easeInOut' },
            }}
            style={{
              position: 'absolute',
              left: `${left}%`,
              top: `${top}%`,
              width: size,
              height: size,
              borderRadius: '50%',
              background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,.85), transparent 38%), ${t.colour}`,
              boxShadow: `0 0 ${size}px ${t.colour}88, inset 0 -4px 10px rgba(0,0,0,.18)`,
            }}
          />
        );
      })}
    </div>
  );
}

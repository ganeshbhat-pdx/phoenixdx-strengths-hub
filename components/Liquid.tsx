'use client';
import { motion } from 'motion/react';

/** Coloured liquid that swells while a file is dragged over or being read. */
export default function Liquid({ active }: { active: boolean }) {
  const colours = ['#7C3AED', '#F06A10', '#0A8FD8', '#0E9F6E'];
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', filter: 'blur(28px)' }}>
      {colours.map((c, i) => (
        <motion.span
          key={c}
          style={{ position: 'absolute', width: 160, height: 160, borderRadius: '50%', background: c, left: `${10 + i * 22}%`, bottom: -120 }}
          animate={active ? { y: [-30, -110, -60], opacity: 0.35, scale: [1, 1.25, 1] } : { y: 0, opacity: 0.12, scale: 1 }}
          transition={active ? { duration: 2.4, repeat: Infinity, repeatType: 'mirror', delay: i * 0.25 } : { duration: 0.6 }}
        />
      ))}
    </div>
  );
}

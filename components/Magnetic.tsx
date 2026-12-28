'use client';
import { useEffect } from 'react';

const REACH = 4; // pixels, at most

/** Lets buttons lean very slightly towards the pointer. One listener covers every `.btn`. */
export default function Magnetic() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let held: HTMLElement | null = null;
    const release = () => {
      held?.style.removeProperty('translate');
      held = null;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('.btn:not([disabled])') ?? null;
      if (el !== held) release();
      if (!el) return;
      held = el;
      const r = el.getBoundingClientRect();
      const lean = (v: number) => Math.max(-1, Math.min(1, v)) * REACH;
      el.style.translate = `${lean((e.clientX - r.left - r.width / 2) / (r.width / 2)).toFixed(1)}px ${lean((e.clientY - r.top - r.height / 2) / (r.height / 2)).toFixed(1)}px`;
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
    return () => {
      release();
      document.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', release);
    };
  }, []);
  return null;
}

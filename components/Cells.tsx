'use client';
import { useEffect, useRef, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';

const PALETTE = [
  [124, 58, 237],
  [240, 106, 16],
  [10, 143, 216],
  [14, 159, 110],
];

/**
 * Soft cells that drift, touch, merge into one another and split apart again.
 * Drawn as a small field and scaled up, so it stays light on the computer.
 */
export default function Cells({ tone = 'light', count = 9, size = 1, seed = 1, className, style }: { tone?: 'light' | 'dark'; count?: number; size?: number; seed?: number; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current!;
    const ctx = el.getContext('2d')!;
    const rnd = (i: number, k: number) => {
      const v = Math.sin((i + 1) * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453;
      return v - Math.floor(v);
    };
    // Cells travel in pairs around a shared centre, so each pair keeps meeting and parting.
    const cells = Array.from({ length: count }, (_, i) => {
      const pair = i >> 1;
      return {
        cx: 0.08 + rnd(pair, 1) * 0.84,
        cy: 0.08 + rnd(pair, 2) * 0.84,
        side: i % 2 ? 1 : -1,
        turn: rnd(pair, 3) * 6.28,
        rate: 0.14 + rnd(pair, 4) * 0.12,
        r: (0.075 + rnd(i, 5) * 0.055) * size,
        c: PALETTE[Math.floor(rnd(i, 6) * PALETTE.length)],
      };
    });
    const fill = tone === 'dark' ? 0.2 : 0.1;
    const rim = tone === 'dark' ? 0.42 : 0.17;
    let image: ImageData | null = null;
    let raf = 0;
    let visible = true;
    let last = -1000;

    function draw(now: number) {
      if (visible && !reduce) raf = requestAnimationFrame(draw);
      if (now - last < 40) return;
      last = now;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      const W = Math.min(220, Math.max(60, Math.round(w / 6)));
      const H = Math.max(40, Math.round((W * h) / w));
      if (el.width !== W || el.height !== H || !image) {
        el.width = W;
        el.height = H;
        image = ctx.createImageData(W, H);
      }
      const t = reduce ? 9 : now / 1000;
      const unit = Math.min(Math.max(W, H), Math.min(W, H) * 1.7);
      const pts = cells.map((c) => {
        const apart = c.r * unit * (1.15 + Math.sin(t * c.rate * 1.9 + c.turn) * 0.95);
        const a = c.turn + t * c.rate * 0.55;
        const r = c.r * unit * (1 + Math.sin(t * 0.7 + c.turn * 3) * 0.05);
        return {
          x: (c.cx + Math.sin(t * c.rate * 0.6 + c.turn) * 0.07) * W + Math.cos(a) * apart * c.side,
          y: (c.cy + Math.cos(t * c.rate * 0.5 + c.turn) * 0.07) * H + Math.sin(a) * apart * c.side,
          r2: r * r,
          c: c.c,
        };
      });
      const d = image.data;
      for (let y = 0, i = 0; y < H; y++)
        for (let x = 0; x < W; x++, i += 4) {
          let f = 0;
          let r = 0;
          let g = 0;
          let b = 0;
          for (const p of pts) {
            const dx = x - p.x;
            const dy = y - p.y;
            const q = p.r2 / (dx * dx + dy * dy + 1);
            const v = q * q;
            f += v;
            r += v * p.c[0];
            g += v * p.c[1];
            b += v * p.c[2];
          }
          if (f < 0.35) {
            d[i + 3] = 0;
            continue;
          }
          const inside = Math.min(1, Math.max(0, (f - 0.7) / 0.6));
          const edge = Math.exp(-(((f - 1.05) / 0.42) ** 2));
          d[i] = r / f;
          d[i + 1] = g / f;
          d[i + 2] = b / f;
          d[i + 3] = 255 * Math.min(1, inside * fill + edge * rim);
        }
      ctx.putImageData(image, 0, 0);
    }
    const seen = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) raf = requestAnimationFrame(draw);
    });
    seen.observe(el);
    raf = requestAnimationFrame(draw);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
    };
  }, [count, reduce, seed, size, tone]);

  return <canvas ref={ref} aria-hidden className={className} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', ...style }} />;
}

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useReducedMotion } from 'motion/react';
import { themeColour } from '@/lib/strengths';
import { sharedTop, type Person } from '@/lib/stats';
import { initials } from './Avatar';
import { jobLine } from '@/lib/cards';
import styles from './sphere.module.css';

interface Node {
  p: Person;
  x: number;
  y: number;
  z: number;
  a: string;
  b: string;
}

/** Everyone in the hub as glass bubbles on a slowly turning globe, joined where they share themes. */
export default function Sphere({ people, myId }: { people: Person[]; myId: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const reduce = useReducedMotion();
  const [tip, setTip] = useState<{ p: Person; x: number; y: number } | null>(null);
  const hits = useRef<{ p: Person; x: number; y: number; r: number }[]>([]);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  const { nodes, links } = useMemo(() => {
    const shown = people.length > 70 ? people.filter((p, i) => i < 70 || p.id === myId) : people;
    const nodes: Node[] = shown.map((p, i) => {
      const y = 1 - ((i + 0.5) / shown.length) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = i * Math.PI * (3 - Math.sqrt(5));
      return { p, x: Math.cos(t) * r, y, z: Math.sin(t) * r, a: themeColour(p.ranking[0]), b: themeColour(p.ranking[1]) };
    });
    const links: [number, number, string][] = [];
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const s = sharedTop(nodes[i].p, nodes[j].p);
        if (s.length >= 2) links.push([i, j, themeColour(s[0])]);
      }
    return { nodes, links };
  }, [people, myId]);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    let raf = 0;
    let visible = true;
    let spin = 0.4;
    let tilt = 0.28;
    let last = 0;
    let grow = reduce ? 1 : 0;

    function draw(now: number) {
      const dt = Math.min(50, now - (last || now));
      last = now;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      grow = Math.min(1, grow + dt / 1300);
      const ease = 1 - Math.pow(1 - grow, 3);
      const over = pointer.current;
      if (!reduce) spin += dt * (over ? 0.00004 : 0.00016);
      const want = 0.28 + (over ? (over.y / h - 0.5) * 0.7 : 0);
      tilt += (want - tilt) * 0.05;

      const R = Math.min(w, h) * 0.39 * ease;
      const base = Math.min(w, h) * 0.052;
      const [cs, sn, ct, st] = [Math.cos(spin), Math.sin(spin), Math.cos(tilt), Math.sin(tilt)];
      const pts = nodes.map((n) => {
        const x = n.x * cs - n.z * sn;
        const z0 = n.x * sn + n.z * cs;
        const y = n.y * ct - z0 * st;
        const z = n.y * st + z0 * ct;
        const k = 1 / (1.55 - z * 0.45) / 0.72;
        return { n, z, x: w / 2 + x * R * k, y: h / 2 + y * R * k, r: base * k * (0.55 + 0.45 * ease) };
      });

      // Core glow
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R * 1.3 + 1);
      g.addColorStop(0, 'rgba(90,150,255,.26)');
      g.addColorStop(1, 'rgba(90,150,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const hovered = over ? [...pts].sort((a, b) => b.z - a.z).find((q) => Math.hypot(q.x - over.x, q.y - over.y) < q.r + 5) : undefined;
      ctx.lineCap = 'round';
      for (const [i, j, c] of links) {
        const [a, b] = [pts[i], pts[j]];
        const lit = hovered && (a === hovered || b === hovered);
        ctx.globalAlpha = lit ? 0.95 : (hovered ? 0.1 : 0.16 + ((a.z + b.z + 2) / 4) * 0.4) * ease;
        ctx.strokeStyle = c;
        ctx.lineWidth = lit ? 2.6 : 1.2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(w / 2 + (a.x + b.x - w) * 0.32, h / 2 + (a.y + b.y - h) * 0.32, b.x, b.y);
        ctx.stroke();
      }
      pts.sort((a, b) => a.z - b.z);
      for (const q of pts) {
        const depth = (q.z + 1) / 2;
        ctx.globalAlpha = (0.3 + depth * 0.7) * ease;
        const halo = ctx.createRadialGradient(q.x, q.y, q.r * 0.6, q.x, q.y, q.r * 1.9);
        halo.addColorStop(0, q.n.a + '66');
        halo.addColorStop(1, q.n.a + '00');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.r * 1.9, 0, 7);
        ctx.fill();
        const body = ctx.createLinearGradient(q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r);
        body.addColorStop(0, q.n.a);
        body.addColorStop(1, q.n.b);
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.r, 0, 7);
        ctx.fill();
        const shine = ctx.createRadialGradient(q.x - q.r * 0.38, q.y - q.r * 0.45, 0, q.x - q.r * 0.3, q.y - q.r * 0.35, q.r * 0.95);
        shine.addColorStop(0, 'rgba(255,255,255,.75)');
        shine.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = shine;
        ctx.fill();
        if (q.n.p.id === myId || q === hovered) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(q.x, q.y, q.r + 4, 0, 7);
          ctx.stroke();
        }
        if (depth > 0.55) {
          ctx.globalAlpha = Math.min(1, (depth - 0.55) * 5) * ease;
          ctx.fillStyle = '#fff';
          ctx.font = `700 ${q.r * 0.76}px Outfit, Helvetica Neue, Arial, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,.45)';
          ctx.shadowBlur = 4;
          ctx.fillText(initials(q.n.p.name), q.x, q.y + 1);
          ctx.shadowBlur = 0;
        }
      }
      ctx.globalAlpha = 1;
      hits.current = [...pts].reverse().map((q) => ({ p: q.n.p, x: q.x, y: q.y, r: q.r + 5 }));
      const at = hovered;
      setTip((cur) => (at ? { p: at.n.p, x: at.x, y: at.y - at.r - 12 } : cur ? null : cur));
      if (visible) raf = requestAnimationFrame(draw);
    }
    const seen = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) {
        last = 0;
        raf = requestAnimationFrame(draw);
      }
    });
    seen.observe(el);
    raf = requestAnimationFrame(draw);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
    };
  }, [nodes, links, myId, reduce]);

  const track = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const at = (e: React.MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return hits.current.find((h) => Math.hypot(h.x - (e.clientX - r.left), h.y - (e.clientY - r.top)) < h.r);
  };

  return (
    <div className={styles.wrap}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        style={{ cursor: tip ? 'pointer' : 'default' }}
        role="img"
        aria-label={`${people.length} people on a turning globe, joined where they share two or more top-five themes`}
        onPointerMove={track}
        onPointerLeave={() => (pointer.current = null)}
        onClick={(e) => {
          const h = at(e);
          if (h) router.push(`/people/${h.p.id}`);
        }}
      />
      {tip && (
        <div className={styles.tip} style={{ left: tip.x, top: tip.y }}>
          <strong>{tip.p.name}</strong>
          <span>{jobLine(tip.p)}</span>
        </div>
      )}
    </div>
  );
}

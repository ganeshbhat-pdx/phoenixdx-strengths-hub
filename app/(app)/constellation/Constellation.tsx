'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide, type SimulationNodeDatum } from 'd3-force';
import { ZoomIn, ZoomOut, Maximize2, Search } from 'lucide-react';
import { DOMAINS, THEMES, findTheme, domain as getDomain } from '@/lib/strengths';
import { leadDomain, sharedTop, type Person } from '@/lib/stats';
import { initials } from '@/components/Avatar';
import ThemeChip from '@/components/ThemeChip';
import EmptyState from '@/components/EmptyState';
import { jobLine } from '@/lib/cards';
import styles from './constellation.module.css';

type Layout = 'tree' | 'web';
type Focus = { kind: 'person'; id: number } | { kind: 'theme'; name: string } | null;

const SIZE = 1090;
const R_DOMAIN = 120;
const R_THEME = 300;
const R_PEOPLE = 470;
const EASE = [0.22, 1, 0.36, 1] as const;

const polar = (angle: number, r: number) => ({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });

// A fixed scatter of faint stars, wide enough to fill the panel on a large screen.
const STARS = Array.from({ length: 150 }, (_, i) => {
  const f = (n: number) => {
    const v = Math.sin((i + 1) * n) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: (f(12.9898) - 0.5) * 2600, y: (f(78.233) - 0.5) * SIZE, r: 0.8 + f(37.719) * 1.6, d: f(4.581) * 6 };
});

export default function Constellation({ people, myId }: { people: Person[]; myId: number | null }) {
  const [layout, setLayout] = useState<Layout>('tree');
  const [focus, setFocus] = useState<Focus>(myId ? { kind: 'person', id: myId } : null);
  const [hover, setHover] = useState<Focus>(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const reduce = useReducedMotion();
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // ---------- Tree layout (radial) ----------
  const tree = useMemo(() => {
    const themePos = new Map(
      THEMES.map((t, i) => {
        const a = (i / THEMES.length) * Math.PI * 2 - Math.PI / 2;
        return [t.name, { ...polar(a, R_THEME), a }];
      }),
    );
    const domainPos = new Map(
      DOMAINS.map((d) => {
        const ts = THEMES.filter((t) => t.domain === d.id).map((t) => themePos.get(t.name)!.a);
        const a = ts.reduce((s, x) => s + x, 0) / ts.length;
        return [d.id, { ...polar(a, R_DOMAIN), a }];
      }),
    );
    const order = [...people].sort((p, q) => {
      const ap = themePos.get(p.ranking[0])!.a;
      const aq = themePos.get(q.ranking[0])!.a;
      return ap - aq || themePos.get(p.ranking[1])!.a - themePos.get(q.ranking[1])!.a;
    });
    const twoRows = order.length > 46;
    const personPos = new Map(
      order.map((p, i) => {
        const a = (i / order.length) * Math.PI * 2 - Math.PI / 2 + Math.PI / Math.max(order.length, 1);
        const r = R_PEOPLE + (twoRows && i % 2 ? 62 : 0);
        return [p.id, { ...polar(a, r), a }];
      }),
    );
    return { themePos, domainPos, personPos };
  }, [people]);

  // ---------- Web layout (force) ----------
  const web = useMemo(() => {
    type N = SimulationNodeDatum & { id: number };
    const nodes: N[] = people.map((p, i) => ({ id: p.id, x: Math.cos(i) * 200, y: Math.sin(i) * 200 }));
    const links: { source: number; target: number; shared: string[] }[] = [];
    for (let i = 0; i < people.length; i++)
      for (let j = i + 1; j < people.length; j++) {
        const s = sharedTop(people[i], people[j]);
        if (s.length >= 2) links.push({ source: people[i].id, target: people[j].id, shared: s });
      }
    const sim = forceSimulation(nodes)
      .force('link', forceLink<N, { source: number; target: number; shared: string[] }>(links.map((l) => ({ ...l }))).id((d) => d.id).distance((l) => 220 - l.shared.length * 40).strength(0.25))
      .force('charge', forceManyBody().strength(-260))
      .force('center', forceCenter(0, 0))
      .force('collide', forceCollide(34))
      .stop();
    for (let i = 0; i < 320; i++) sim.tick();
    // Lay the longest direction across the panel, then spread everyone out to fill the tree's space.
    const [sxx, syy, sxy] = nodes.reduce(([a, b, c], n) => [a + n.x! ** 2, b + n.y! ** 2, c + n.x! * n.y!], [0, 0, 0]);
    const turn = -Math.atan2(2 * sxy, sxx - syy) / 2;
    for (const n of nodes) [n.x, n.y] = [n.x! * Math.cos(turn) - n.y! * Math.sin(turn), n.x! * Math.sin(turn) + n.y! * Math.cos(turn)];
    const fit = (axis: 'x' | 'y', half: number) => {
      const lo = Math.min(...nodes.map((n) => n[axis]!));
      const hi = Math.max(...nodes.map((n) => n[axis]!));
      for (const n of nodes) n[axis] = hi > lo ? ((n[axis]! - lo) / (hi - lo) - 0.5) * 2 * half : 0;
    };
    fit('x', 490);
    fit('y', 450);
    for (const n of nodes) n.vx = n.vy = 0;
    const relax = forceSimulation(nodes).force('collide', forceCollide(48)).stop();
    for (let i = 0; i < 80; i++) relax.tick();
    fit('x', 490);
    fit('y', 450);
    const pos = new Map(nodes.map((n) => [n.id, { x: n.x!, y: n.y! }]));
    return { pos, links };
  }, [people]);

  const active = hover ?? focus;
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const activePerson = active?.kind === 'person' ? byId.get(active.id) : undefined;

  // Who is lit up for the current focus.
  const lit = useMemo(() => {
    if (!active) return null;
    if (active.kind === 'theme') return new Set(people.filter((p) => p.ranking.slice(0, 5).includes(active.name)).map((p) => p.id));
    const me = byId.get(active.id);
    if (!me) return null;
    return new Set([me.id, ...people.filter((p) => p.id !== me.id && sharedTop(me, p).length >= (layout === 'web' ? 2 : 1)).map((p) => p.id)]);
  }, [active, people, byId, layout]);
  const litThemes = useMemo(() => {
    if (!active) return null;
    if (active.kind === 'theme') return new Set([active.name]);
    return new Set(byId.get(active.id)?.ranking.slice(0, 5) ?? []);
  }, [active, byId]);

  const pos = (id: number) => (layout === 'tree' ? tree.personPos.get(id)! : web.pos.get(id)!);

  function zoom(f: number) {
    setView((v) => ({ ...v, k: Math.min(4, Math.max(0.5, v.k * f)) }));
  }
  function onWheel(e: React.WheelEvent) {
    // A plain scroll moves the page; a trackpad pinch (or Ctrl + scroll) zooms.
    if (!e.ctrlKey) return;
    zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1);
  }
  function onDown(e: React.PointerEvent) {
    if ((e.target as Element).closest('[data-node]')) return;
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function onMove(e: React.PointerEvent) {
    const d = drag.current;
    const svg = svgRef.current;
    if (!d || !svg) return;
    const scale = SIZE / Math.min(svg.getBoundingClientRect().width, svg.getBoundingClientRect().height) / view.k;
    setView((v) => ({ ...v, x: d.vx + (e.clientX - d.x) * scale, y: d.vy + (e.clientY - d.y) * scale }));
  }
  function onUp() {
    drag.current = null;
  }

  function find(q: string) {
    setQuery(q);
    const needle = q.trim().toLowerCase();
    if (!needle) return;
    const p = people.find((x) => x.name.toLowerCase().includes(needle));
    if (p) setFocus({ kind: 'person', id: p.id });
    else {
      const t = THEMES.find((x) => x.name.toLowerCase().startsWith(needle));
      if (t) setFocus({ kind: 'theme', name: t.name });
    }
  }

  if (!people.length) {
    return (
      <div className="stack" style={{ gap: 'var(--gap)' }}>
        <Header />
        <EmptyState title="The constellation lights up as people join" />
      </div>
    );
  }

  const dim = (on: boolean) => (lit ? (on ? 1 : 0.12) : 1);

  return (
    <div className="stack" style={{ gap: 'var(--gap)' }}>
      <Header />
      <div className={`glass dark ${styles.panel}`}>
        <div className={styles.toolbar}>
          <div className={styles.segment} role="tablist" aria-label="Layout">
            {(['tree', 'web'] as const).map((l) => (
              <button key={l} role="tab" aria-selected={layout === l} className={`${styles.segBtn} ${layout === l ? styles.segOn : ''}`} onClick={() => setLayout(l)}>
                {layout === l && <motion.span layoutId="cl-seg" className={styles.segPill} transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                <span>{l === 'tree' ? 'Strengths tree' : 'People web'}</span>
              </button>
            ))}
          </div>
          <label className={styles.search}>
            <Search size={20} aria-hidden />
            <span className="sr-only">Find a person or theme</span>
            <input value={query} onChange={(e) => find(e.target.value)} placeholder="Find a person or theme" />
          </label>
          <div className={styles.zoom}>
            <button onClick={() => zoom(1.25)} aria-label="Zoom in">
              <ZoomIn size={22} />
            </button>
            <button onClick={() => zoom(0.8)} aria-label="Zoom out">
              <ZoomOut size={22} />
            </button>
            <button
              onClick={() => {
                setView({ k: 1, x: 0, y: 0 });
                setFocus(null);
                setQuery('');
              }}
              aria-label="Reset view"
            >
              <Maximize2 size={20} />
            </button>
          </div>
        </div>

        <svg
          ref={svgRef}
          className={styles.svg}
          viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
          onWheel={onWheel}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          onClick={(e) => {
            if (!(e.target as Element).closest('[data-node]')) setFocus(null);
          }}
          role="img"
          aria-label={`Constellation of ${people.length} people connected by shared top five themes`}
        >
          <defs>
            <radialGradient id="core" cx="35%" cy="30%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g aria-hidden>
            {STARS.map((s, i) => (
              <circle key={i} className={styles.star} style={{ animationDelay: `${-s.d}s` }} cx={s.x} cy={s.y} r={s.r} fill="#cfe4ff" />
            ))}
          </g>
          <motion.g animate={{ x: view.x, y: view.y, scale: view.k }} transition={{ type: 'spring', stiffness: 220, damping: 30 }}>
            <AnimatePresence mode="wait">
              {layout === 'tree' ? (
                <motion.g key="tree" initial={{ opacity: 0, scale: 0.85, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.9, ease: EASE }}>
                  {/* Guide rings */}
                  {[R_DOMAIN, R_THEME, R_PEOPLE].map((r) => (
                    <circle key={r} r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeDasharray="2 8" />
                  ))}
                  {/* Trunk: centre → domains → themes */}
                  {DOMAINS.map((d) => {
                    const dp = tree.domainPos.get(d.id)!;
                    return (
                      <g key={d.id}>
                        <motion.line x1={0} y1={0} x2={dp.x} y2={dp.y} stroke={d.colour} strokeWidth={4} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: lit ? 0.25 : 0.8 }} transition={{ duration: 0.8 }} />
                        {THEMES.filter((t) => t.domain === d.id).map((t) => {
                          const tp = tree.themePos.get(t.name)!;
                          return (
                            <motion.path
                              key={t.name}
                              d={`M${dp.x},${dp.y} Q${dp.x * 1.9},${dp.y * 1.9} ${tp.x},${tp.y}`}
                              fill="none"
                              stroke={d.colour}
                              strokeWidth={1.6}
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1, opacity: litThemes ? (litThemes.has(t.name) ? 0.9 : 0.12) : 0.45 }}
                              transition={{ duration: 1, delay: 0.3 }}
                            />
                          );
                        })}
                      </g>
                    );
                  })}
                  {/* Branches: people → their top five themes */}
                  {people.map((p) => {
                    const pp = tree.personPos.get(p.id)!;
                    const on = !lit || (active?.kind === 'person' ? active.id === p.id : lit.has(p.id));
                    return p.ranking.slice(0, 5).map((t, i) => {
                      const tp = tree.themePos.get(t)!;
                      const showForTheme = active?.kind === 'theme' ? t === active.name : true;
                      const visible = on && showForTheme;
                      return (
                        <motion.path
                          key={`${p.id}-${t}`}
                          d={`M${pp.x},${pp.y} Q${(pp.x + tp.x) * 0.36},${(pp.y + tp.y) * 0.36} ${tp.x},${tp.y}`}
                          fill="none"
                          stroke={findTheme(t)!.colour}
                          strokeWidth={visible && lit ? 3.2 - i * 0.4 : 1.5}
                          strokeLinecap="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: lit ? (visible ? 0.95 : 0.03) : 0.42 - i * 0.05 }}
                          transition={{ pathLength: { duration: 1.4, delay: 0.5 + i * 0.08, ease: EASE }, opacity: { duration: 0.35 } }}
                        />
                      );
                    });
                  })}
                  {/* Light travelling along the focused person's branches */}
                  {!reduce &&
                    activePerson &&
                    activePerson.ranking.slice(0, 5).map((t, i) => {
                      const pp = tree.personPos.get(activePerson.id)!;
                      const tp = tree.themePos.get(t)!;
                      return (
                        <circle key={`${activePerson.id}-${t}`} r={6 - i * 0.5} fill="#fff" stroke="#fff" strokeOpacity={0.25} strokeWidth={7}>
                          <animateMotion
                            dur={`${2 + i * 0.3}s`}
                            repeatCount="indefinite"
                            path={`M${pp.x},${pp.y} Q${(pp.x + tp.x) * 0.36},${(pp.y + tp.y) * 0.36} ${tp.x},${tp.y}`}
                          />
                        </circle>
                      );
                    })}
                  {/* Theme nodes */}
                  {THEMES.map((t, i) => {
                    const tp = tree.themePos.get(t.name)!;
                    const on = !litThemes || litThemes.has(t.name);
                    const label = polar(tp.a, R_THEME - 30);
                    const deg = (tp.a * 180) / Math.PI;
                    const flip = deg > 90 && deg < 270;
                    return (
                      <motion.g
                        key={t.name}
                        data-node
                        style={{ cursor: 'pointer' }}
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: on ? 1 : 0.25, scale: 1 }}
                        transition={{ delay: 0.2 + i * 0.015, type: 'spring', stiffness: 260, damping: 20 }}
                        onPointerEnter={() => setHover({ kind: 'theme', name: t.name })}
                        onPointerLeave={() => setHover(null)}
                        onClick={() => setFocus({ kind: 'theme', name: t.name })}
                      >
                        <circle cx={tp.x} cy={tp.y} r={16} fill={t.colour} filter="url(#glow)" />
                        <circle cx={tp.x} cy={tp.y} r={16} fill="url(#core)" opacity={0.55} />
                        <text
                          x={label.x}
                          y={label.y}
                          fill="#fff"
                          fontSize={17}
                          fontWeight={700}
                          dominantBaseline="middle"
                          textAnchor={flip ? 'start' : 'end'}
                          transform={`rotate(${flip ? deg + 180 : deg} ${label.x} ${label.y})`}
                          style={{ pointerEvents: 'none', paintOrder: 'stroke', stroke: 'rgba(5,19,39,.85)', strokeWidth: 4 }}
                        >
                          {t.name}
                        </text>
                      </motion.g>
                    );
                  })}
                  {/* Domain + core */}
                  {DOMAINS.map((d) => {
                    const dp = tree.domainPos.get(d.id)!;
                    return (
                      <g key={d.id}>
                        <circle cx={dp.x} cy={dp.y} r={26} fill={d.colour} filter="url(#glow)" />
                        <circle cx={dp.x} cy={dp.y} r={26} fill="url(#core)" opacity={0.5} />
                      </g>
                    );
                  })}
                  <circle r={44} fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.4)" />
                  <image href="/brand/pdx-icon.png" x={-24} y={-21} width={48} height={42} />
                </motion.g>
              ) : (
                <motion.g key="web" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.8, ease: EASE }}>
                  {web.links.map((l, i) => {
                    const a = web.pos.get(l.source)!;
                    const b = web.pos.get(l.target)!;
                    const on =
                      !active ||
                      (active.kind === 'person' && (l.source === active.id || l.target === active.id)) ||
                      (active.kind === 'theme' && l.shared.includes(active.name));
                    const colour = findTheme(active?.kind === 'theme' && l.shared.includes(active.name) ? active.name : l.shared[0])!.colour;
                    return (
                      <motion.line
                        key={i}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={colour}
                        strokeWidth={l.shared.length * 1.4}
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: active ? (on ? 0.9 : 0.04) : 0.28 }}
                        transition={{ pathLength: { duration: 1.2, delay: 0.2 + (i % 40) * 0.01 }, opacity: { duration: 0.3 } }}
                      />
                    );
                  })}
                </motion.g>
              )}
            </AnimatePresence>

            {/* People nodes (shared by both layouts so they glide between them) */}
            {people.map((p, i) => {
              const pp = pos(p.id);
              const lead = getDomain(leadDomain(p));
              const on = !lit || lit.has(p.id);
              const isFocus = active?.kind === 'person' && active.id === p.id;
              const r = isFocus ? 32 : 25;
              return (
                <motion.g
                  key={p.id}
                  data-node
                  style={{ cursor: 'pointer' }}
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
                  animate={{ x: pp.x, y: pp.y, opacity: dim(on), scale: 1 }}
                  transition={{ type: 'spring', stiffness: 70, damping: 16, delay: layout === 'tree' ? 0.1 + (i % 60) * 0.012 : 0 }}
                  onPointerEnter={() => setHover({ kind: 'person', id: p.id })}
                  onPointerLeave={() => setHover(null)}
                  onClick={() => setFocus({ kind: 'person', id: p.id })}
                >
                  <title>{`${p.name}, ${jobLine(p)}`}</title>
                  {p.id === myId && <circle r={r + 8} fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="4 5" />}
                  <circle r={r} fill={findTheme(p.ranking[0])!.colour} stroke={lead.colour} strokeWidth={4} filter={isFocus ? 'url(#glow)' : undefined} />
                  <circle r={r} fill="url(#core)" opacity={0.6} />
                  {p.photo ? (
                    <image href={p.photo} x={3 - r} y={3 - r} width={(r - 3) * 2} height={(r - 3) * 2} preserveAspectRatio="xMidYMid slice" style={{ clipPath: 'circle(50%)', pointerEvents: 'none' }} />
                  ) : (
                    <text textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={isFocus ? 18 : 14} fontWeight={700} style={{ fontFamily: 'var(--display)', pointerEvents: 'none', textShadow: '0 1px 2px rgba(0,0,0,.4)' }}>
                      {initials(p.name)}
                    </text>
                  )}
                  {(isFocus || layout === 'web') && (
                    <text y={r + 20} textAnchor="middle" fill="#fff" fontSize={15} fontWeight={700} style={{ pointerEvents: 'none', paintOrder: 'stroke', stroke: 'rgba(5,19,39,.9)', strokeWidth: 4 }}>
                      {p.name.split(' ')[0]}
                    </text>
                  )}
                </motion.g>
              );
            })}
          </motion.g>
        </svg>

        {/* Detail card */}
        <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={!active ? 'all' : active.kind === 'person' ? `p${active.id}` : `t${active.name}`}
              className={styles.detail}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              {active?.kind === 'person' && activePerson ? (
                <PersonDetail p={activePerson} people={people} />
              ) : active?.kind === 'theme' ? (
                <ThemeDetail name={active.name} people={people} />
              ) : (
                <div className="stack" style={{ gap: 6, color: '#cfe0f3' }}>
                  <strong style={{ color: '#fff', fontSize: '1.2rem' }}>{people.length} people, 34 themes</strong>
                  Choose any bubble to light up its connections.
                </div>
              )}
            </motion.div>
        </AnimatePresence>

        <div className={styles.legend}>
          {DOMAINS.map((d) => (
            <span key={d.id}>
              <i style={{ background: d.colour }} />
              {d.name}
            </span>
          ))}
        </div>
      </div>
      <p className="muted">
        {layout === 'tree'
          ? 'Each person sits on the outer ring and sends a branch to each of their top five themes. People with the same number one theme sit side by side.'
          : 'People are linked when they share two or more top-five themes. Thicker lines mean more in common.'}{' '}
        Hover or tap anyone to light up their connections. Use the buttons to zoom, and drag to move around.
      </p>
    </div>
  );
}

function Header() {
  return (
    <div className="stack" style={{ gap: 8 }}>
      <span className="eyebrow">Constellation</span>
      <h1>How we’re connected</h1>
      <p className="lede">Every line is a shared strength. Together they show how PhoenixDX holds together.</p>
    </div>
  );
}

function PersonDetail({ p, people }: { p: Person; people: Person[] }) {
  const connections = people.filter((o) => o.id !== p.id && sharedTop(p, o).length > 0).length;
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div>
        <Link href={`/people/${p.id}`} style={{ color: '#fff', fontWeight: 800, fontSize: '1.3rem', textDecoration: 'none' }}>
          {p.name}
        </Link>
        <div style={{ color: '#cfe0f3' }}>
          {jobLine(p)}
        </div>
        {p.email && (
          <a href={`mailto:${p.email}`} style={{ color: '#8cc6ed' }}>
            {p.email}
          </a>
        )}
      </div>
      <div className="chips">
        {p.ranking.slice(0, 5).map((t, i) => (
          <ThemeChip key={t} name={t} rank={i + 1} />
        ))}
      </div>
      <div style={{ color: '#cfe0f3' }}>
        Shares at least one top-five theme with <strong style={{ color: '#fff' }}>{connections}</strong> {connections === 1 ? 'colleague' : 'colleagues'}.
      </div>
    </div>
  );
}

function ThemeDetail({ name, people }: { name: string; people: Person[] }) {
  const t = findTheme(name)!;
  const holders = people.filter((p) => p.ranking.slice(0, 5).includes(name));
  return (
    <div className="stack" style={{ gap: 10 }}>
      <ThemeChip name={name} size="lg" />
      <div style={{ color: '#e6eef8' }}>{t.blurb}</div>
      <div style={{ color: '#cfe0f3' }}>
        <strong style={{ color: '#fff' }}>{holders.length}</strong> {holders.length === 1 ? 'person has' : 'people have'} this in their top five
        {holders.length ? `: ${holders.slice(0, 8).map((h) => h.name.split(' ')[0]).join(', ')}${holders.length > 8 ? '…' : ''}` : '.'}
      </div>
      <Link href={`/hub?view=theme&theme=${encodeURIComponent(name)}`} style={{ color: '#8cc6ed', fontWeight: 700 }}>
        Open in the hub
      </Link>
    </div>
  );
}

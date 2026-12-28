'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Sparkles, Mail, RotateCcw, ChevronRight, Briefcase, Users } from 'lucide-react';
import { mostSimilarTo, percent, type Person, type Pair } from '@/lib/stats';
import { themeColour } from '@/lib/strengths';
import GlassCard from '@/components/GlassCard';
import ThemeChip from '@/components/ThemeChip';
import Avatar, { initials } from '@/components/Avatar';
import Cells from '@/components/Cells';
import styles from './match.module.css';

type Phase = 'idle' | 'searching' | 'found';
const EASE = [0.22, 1, 0.36, 1] as const;
const SEARCH_MS = 2800;

export default function MatchView({ people, myId, startId }: { people: Person[]; myId: number | null; startId: number | null }) {
  const reduce = useReducedMotion();
  const [forId, setForId] = useState<number | null>(startId);
  const [phase, setPhase] = useState<Phase>('idle');
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const me = people.find((p) => p.id === forId) ?? null;
  const matches = useMemo<Pair[]>(() => (me ? mostSimilarTo(me, people, 5) : []), [me, people]);
  const match = matches[index];
  const others = useMemo(() => people.filter((p) => p.id !== forId).slice(0, 18), [people, forId]);

  function start(nextIndex = 0) {
    setIndex(nextIndex);
    setRun((r) => r + 1);
    setPhase('searching');
    setTimeout(() => setPhase('found'), reduce ? 300 : SEARCH_MS);
  }

  if (people.length < 2) {
    return (
      <Intro>
        <GlassCard className="pad">
          <p className="lede">Matching starts once at least two people have added their results.</p>
          <Link href="/directory/new" className="btn btn-primary btn-lg" style={{ marginTop: 20 }}>
            Add my results
          </Link>
        </GlassCard>
      </Intro>
    );
  }

  return (
    <Intro>
      <GlassCard className="pad-sm">
        <div className="row" style={{ alignItems: 'end' }}>
          <label className="field" style={{ flex: '1 1 320px' }}>
            <span>Find the closest match for</span>
            <select
              className="select"
              value={forId ?? ''}
              onChange={(e) => {
                setForId(Number(e.target.value) || null);
                setPhase('idle');
              }}
            >
              <option value="">Choose a person</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id === myId ? `Me (${p.name})` : p.name}
                </option>
              ))}
            </select>
          </label>
          {!myId && (
            <Link href="/directory/new" className="btn btn-glass">
              Add my own results
            </Link>
          )}
        </div>
      </GlassCard>

      <div className={`glass dark ${styles.stage}`}>
        <div className={styles.stageGlow} aria-hidden />
        <Cells tone="dark" count={10} seed={11} />
        {me ? (
          <Stage key={`${me.id}-${run}`} me={me} match={phase === 'found' ? match : undefined} phase={phase} others={others} reduce={!!reduce} />
        ) : (
          <p style={{ position: 'relative', color: '#cfe0f3', fontSize: '1.2rem' }}>Choose a person to begin.</p>
        )}
        <div className={styles.cta}>
          {phase === 'idle' && me && (
            <motion.button
              className="btn btn-primary btn-lg"
              onClick={() => start(0)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Sparkles size={22} aria-hidden /> {me.id === myId ? 'Find my closest match' : `Find ${me.name.split(' ')[0]}’s closest match`}
            </motion.button>
          )}
          {phase === 'searching' && (
            <motion.p className={styles.searching} initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="status">
              Comparing strengths across {people.length - 1} colleagues…
            </motion.p>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'found' && me && match && (
          <motion.div
            key={`${match.b.id}-${run}`}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.7, delay: reduce ? 0 : 1.1, ease: EASE }}
          >
            <Result me={me} pair={match} rank={index} total={matches.length} onNext={() => start((index + 1) % matches.length)} onAgain={() => setPhase('idle')} />
          </motion.div>
        )}
      </AnimatePresence>
    </Intro>
  );
}

function Intro({ children }: { children: React.ReactNode }) {
  return (
    <div className="stack" style={{ gap: 'var(--gap)' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">Match</span>
        <h1>Find your closest match</h1>
        <p className="lede">We compare the top ten themes of everyone in the hub and pair you with the colleague whose strengths overlap yours the most.</p>
      </div>
      {children}
    </div>
  );
}

function Bubble({ p, size, ring }: { p: Person; size: number; ring?: boolean }) {
  const a = themeColour(p.ranking[0]);
  const b = themeColour(p.ranking[1]);
  return (
    <div
      className={`${styles.bubble} cell`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.32,
        background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.65), transparent 38%), radial-gradient(circle at 70% 80%, rgba(0,0,0,.18), transparent 50%), linear-gradient(140deg, ${a}, ${b})`,
        boxShadow: `0 0 ${size * 0.5}px ${a}66, inset 0 -6px 18px rgba(0,0,0,.2), inset 0 2px 0 rgba(255,255,255,.45)`,
        outline: ring ? '3px solid rgba(255,255,255,.85)' : undefined,
        outlineOffset: ring ? 4 : undefined,
      }}
    >
      {p.photo ? <img src={p.photo} alt="" className="face" style={{ '--in': `${size * 0.045}px` } as React.CSSProperties} /> : initials(p.name)}
    </div>
  );
}

function Stage({ me, match, phase, others, reduce }: { me: Person; match?: Pair; phase: Phase; others: Person[]; reduce: boolean }) {
  const found = phase === 'found' && match;
  const [spread, setSpread] = useState(210);
  useEffect(() => setSpread(window.innerWidth < 640 ? 145 : 210), []);
  return (
    <div className={styles.field}>
      {/* Orbit of colleagues while searching */}
      <AnimatePresence>
        {phase === 'searching' && (
          <motion.div
            className={styles.orbit}
            initial={{ opacity: 0, scale: 0.6, rotate: 0 }}
            animate={{ opacity: 1, scale: 1, rotate: 360 }}
            exit={{ opacity: 0, scale: 1.3 }}
            transition={{ rotate: { duration: 2.8, ease: 'easeInOut' }, opacity: { duration: 0.4 }, scale: { duration: 0.8, ease: EASE } }}
          >
            {others.map((o, i) => {
              const ang = (i / others.length) * Math.PI * 2;
              const r = 190 + (i % 2) * 36;
              return (
                <motion.div
                  key={o.id}
                  className={styles.orbiter}
                  style={{ x: Math.cos(ang) * r, y: Math.sin(ang) * r * 0.62 }}
                  animate={{ scale: [0.7, 1.08, 0.85] }}
                  transition={{ duration: 1.4, repeat: Infinity, repeatType: 'mirror', delay: i * 0.07 }}
                >
                  {/* Counter-rotate so initials stay upright while the ring spins. */}
                  <motion.div animate={{ rotate: -360 }} transition={{ duration: 2.8, ease: 'easeInOut' }}>
                    <Bubble p={o} size={48} />
                  </motion.div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sonar rings */}
      {phase === 'searching' &&
        !reduce &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className={styles.ring}
            initial={{ scale: 0.5, opacity: 0.6 }}
            animate={{ scale: 3.2, opacity: 0 }}
            transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }}
          />
        ))}

      {/* Burst on match */}
      {found &&
        !reduce &&
        Array.from({ length: 26 }).map((_, i) => {
          const ang = (i / 26) * Math.PI * 2;
          const dist = 140 + (i % 4) * 45;
          const c = themeColour((match.shared[i % Math.max(match.shared.length, 1)] ?? me.ranking[i % 5]) as string);
          return (
            <motion.span
              key={i}
              className={styles.spark}
              style={{ background: c, boxShadow: `0 0 12px ${c}` }}
              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
              animate={{ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist * 0.7, scale: [0, 1.2, 0], opacity: [1, 1, 0] }}
              transition={{ duration: 1.3, delay: 0.45, ease: 'easeOut' }}
            />
          );
        })}

      {/* The two bubbles pour into each other */}
      {found && <LiquidBridge from={themeColour(me.ranking[0])} to={themeColour(match.b.ranking[0])} spread={spread} still={reduce} />}

      {/* Shared-theme bubbles forming a bridge */}
      {found &&
        match.shared.map((t, i) => {
          const n = match.shared.length;
          const x = n === 1 ? 0 : (-0.4 + (0.8 / (n - 1)) * i) * spread;
          const y = (i % 2 === 0 ? -1 : 1) * 34;
          return (
            <motion.div
              key={t}
              className={styles.sharedBubble}
              style={{ background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,.8), transparent 40%), ${themeColour(t)}`, boxShadow: `0 0 26px ${themeColour(t)}aa` }}
              initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
              animate={{ x, y, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.75 + i * 0.12 }}
              title={t}
            />
          );
        })}

      {/* You */}
      <motion.div
        className={styles.center}
        animate={found ? { x: -spread, scale: 1 } : phase === 'searching' ? { x: 0, scale: [1, 1.06, 1] } : { x: 0, scale: [1, 1.03, 1] }}
        transition={found ? { type: 'spring', stiffness: 120, damping: 14, delay: 0.2 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Bubble p={me} size={found ? 128 : 150} ring />
        <span className={styles.name} style={{ opacity: phase === 'searching' ? 0 : 1, transition: 'opacity .3s' }}>
          {me.name.split(' ')[0]}
        </span>
      </motion.div>

      {/* Your match */}
      {found && (
        <motion.div
          className={styles.center}
          initial={{ x: 320, y: -180, scale: 0.2, opacity: 0 }}
          animate={{ x: spread, y: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 110, damping: 13, delay: 0.15 }}
        >
          <Bubble p={match.b} size={128} ring />
          <span className={styles.name}>{match.b.name.split(' ')[0]}</span>
        </motion.div>
      )}

      {/* Score pill */}
      {found && (
        <motion.div
          className={styles.score}
          initial={{ opacity: 0, y: 30, scale: 0.6 }}
          animate={{ opacity: 1, y: 138, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 1.0 }}
        >
          {percent(match.score)} strengths overlap
        </motion.div>
      )}
    </div>
  );
}

/** Liquid that joins two bubbles: soft circles fused into one shape by a goo filter. */
function LiquidBridge({ from, to, spread, still }: { from: string; to: string; spread: number; still: boolean }) {
  const drops = 9;
  return (
    <svg className={styles.liquid} viewBox="-320 -150 640 300" aria-hidden>
      <defs>
        <linearGradient id="pour" gradientUnits="userSpaceOnUse" x1={-spread} x2={spread} y1={0} y2={0}>
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <filter id="goo" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="13" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
          {/* A soft highlight along the top, so it reads as liquid */}
          <feGaussianBlur in="goo" stdDeviation="7" result="h" />
          <feSpecularLighting in="h" surfaceScale="7" specularConstant="0.75" specularExponent="16" lightingColor="#fff" result="s">
            <feDistantLight azimuth={-90} elevation={48} />
          </feSpecularLighting>
          <feComposite in="s" in2="goo" operator="in" result="shine" />
          <feComposite in="goo" in2="shine" operator="arithmetic" k2="1" k3="0.5" />
        </filter>
      </defs>
      <g filter="url(#goo)" fill="url(#pour)">
        <motion.circle r={70} cy={0} initial={{ cx: 0 }} animate={{ cx: -spread }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.2 }} />
        <motion.circle r={70} cy={0} initial={{ cx: spread * 1.5 }} animate={{ cx: spread }} transition={{ type: 'spring', stiffness: 110, damping: 13, delay: 0.15 }} />
        {Array.from({ length: drops }, (_, i) => {
          const u = (i / (drops - 1)) * 2 - 1;
          const r = 19 + Math.abs(u) * 17;
          return (
            <motion.circle
              key={i}
              cx={u * (spread - 46)}
              initial={{ r: 0, cy: 0 }}
              animate={still ? { r, cy: 0 } : { r: [0, r * 1.35, r], cy: [0, Math.sin(i * 1.9) * 11, 0, -Math.sin(i * 1.9) * 11, 0] }}
              transition={still ? { duration: 0 } : { r: { duration: 1.1, delay: 0.45 + Math.abs(u) * 0.05, ease: EASE }, cy: { duration: 4.6, delay: 0.6, repeat: Infinity, ease: 'easeInOut' } }}
            />
          );
        })}
      </g>
    </svg>
  );
}

function Result({ me, pair, rank, total, onNext, onAgain }: { me: Person; pair: Pair; rank: number; total: number; onNext: () => void; onAgain: () => void }) {
  const them = pair.b;
  const first = them.name.split(' ')[0];
  return (
    <GlassCard className="pad stack" style={{ gap: 24 }}>
      <div className="spread" style={{ alignItems: 'flex-start' }}>
        <div className="row wrap-sm" style={{ gap: 20, flexWrap: 'nowrap' }}>
          <Avatar name={them.name} ranking={them.ranking} photo={them.photo} size={88} />
          <div className="stack" style={{ gap: 6 }}>
            <span className="eyebrow">{rank === 0 ? 'Closest match' : `Match number ${rank + 1}`}</span>
            <h2 style={{ fontSize: '2rem' }}>{them.name}</h2>
            <div className="row" style={{ gap: '6px 20px', fontWeight: 600, color: 'var(--navy)' }}>
              <span className="row" style={{ gap: 8 }}>
                <Briefcase size={20} aria-hidden /> {them.role || 'Role not added yet'}
              </span>
              <span className="row" style={{ gap: 8 }}>
                <Users size={20} aria-hidden /> {them.team || 'Team not added yet'}
              </span>
            </div>
            {them.email && (
              <a href={`mailto:${them.email}`} className="row" style={{ gap: 8, fontSize: '1.1rem' }}>
                <Mail size={20} aria-hidden /> {them.email}
              </a>
            )}
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--display)', fontSize: '3.4rem', fontWeight: 700, color: 'var(--navy)', lineHeight: 1, letterSpacing: '-0.03em' }}>{percent(pair.score)}</div>
          <div className="small muted" style={{ fontWeight: 600 }}>
            overlap in top ten
          </div>
        </div>
      </div>

      <div className="stack" style={{ gap: 10 }}>
        <span className="label">
          {pair.shared.length ? `You both have these in your top five` : 'Your top tens overlap, though your top fives differ'}
        </span>
        <div className="chips">
          {pair.shared.map((t) => (
            <ThemeChip key={t} name={t} size="lg" />
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="stack" style={{ gap: 10 }}>
          <span className="label">{me.name.split(' ')[0]}’s top five</span>
          <div className="chips">
            {me.ranking.slice(0, 5).map((t, i) => (
              <ThemeChip key={t} name={t} rank={i + 1} />
            ))}
          </div>
        </div>
        <div className="stack" style={{ gap: 10 }}>
          <span className="label">{first}’s top five</span>
          <div className="chips">
            {them.ranking.slice(0, 5).map((t, i) => (
              <ThemeChip key={t} name={t} rank={i + 1} />
            ))}
          </div>
        </div>
      </div>

      <div className="row">
        {them.email && (
          <a
            className="btn btn-primary btn-lg"
            href={`mailto:${them.email}?subject=${encodeURIComponent('We’re a strengths match!')}&body=${encodeURIComponent(
              `Hi ${first},\n\nThe PhoenixDX Strengths Hub says we share ${pair.shared.length ? pair.shared.join(', ') : 'a lot of strengths'}. Keen to grab a coffee and compare notes?\n\n${me.name.split(' ')[0]}`,
            )}`}
          >
            <Mail size={20} aria-hidden /> Say hello to {first}
          </a>
        )}
        <Link href={`/people/${them.id}`} className="btn btn-glass btn-lg">
          View profile
        </Link>
        {total > 1 && (
          <button className="btn btn-glass btn-lg" onClick={onNext}>
            Next closest <ChevronRight size={20} aria-hidden />
          </button>
        )}
        <button className="btn btn-glass btn-lg" onClick={onAgain}>
          <RotateCcw size={18} aria-hidden /> Start over
        </button>
      </div>
    </GlassCard>
  );
}

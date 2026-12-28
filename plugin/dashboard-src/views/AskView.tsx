import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUp, Square } from 'lucide-react';
import Link from 'next/link';
import { THEMES } from '@/lib/strengths';
import { use, useHub } from '../lib/data';
import { buildMessages, EXAMPLES, preparedAnswer, readAnswer, type Sample, type Turn } from '../lib/ask';
import Card, { isWide } from './Card';

let kept: Turn[] = []; // survives moving between views
const EASE = [0.22, 1, 0.36, 1] as const;
const ORBS = THEMES.filter((_, i) => i % 2 === 0);

interface StageProps {
  title: string;
  q: string;
  setQ(v: string): void;
  busy?: string | null;
  onAsk(question: string): void;
  onStop?(): void;
}

/** The question box among drifting theme bubbles. Also the opening picture on the home page. */
export function AskStage({ title, q, setQ, busy, onAsk, onStop }: StageProps) {
  return (
      <section className="glass dark ask-stage">
        <div aria-hidden className="ask-orbs">
          {ORBS.map((t, i) => (
            <motion.span
              key={t.name}
              style={{ left: `${(i / (ORBS.length - 1)) * 100}%`, top: `${18 + ((i * 37) % 64)}%`, width: 16 + ((i * 11) % 30), height: 16 + ((i * 11) % 30), background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,.8), transparent 42%), ${t.colour}`, boxShadow: `0 0 34px ${t.colour}88` }}
              animate={busy ? { y: [0, -34, 0], scale: [1, 1.25, 1] } : { y: [0, -16, 0] }}
              transition={{ duration: busy ? 1.3 : 5 + (i % 4), repeat: Infinity, delay: i * 0.12, ease: 'easeInOut' }}
            />
          ))}
        </div>
        <div className="ask-inner">
          <h1>{title}</h1>
          <form
            className="ask-box"
            onSubmit={(e) => {
              e.preventDefault();
              onAsk(q);
            }}
          >
            <label className="sr-only" htmlFor="question">Your question</label>
            <textarea
              id="question"
              rows={1}
              value={q}
              disabled={!!busy}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  onAsk(q);
                }
              }}
              placeholder="Ask in your own words"
            />
            {busy ? (
              <button type="button" className="ask-send" aria-label="Stop" onClick={onStop}><Square size={20} /></button>
            ) : (
              <button className="ask-send" aria-label="Ask" disabled={!q.trim()}><ArrowUp size={24} /></button>
            )}
          </form>
          {busy ? (
            <p role="status" className="ask-status">Looking into “{busy}”</p>
          ) : (
            <div className="ask-examples">
              {EXAMPLES.map((e) => (
                <button key={e.q} onClick={() => onAsk(e.q)}>{e.q}</button>
              ))}
            </div>
          )}
        </div>
      </section>
  );
}

export default function AskView({ first }: { first?: string }) {
  const { people } = useHub();
  const [turns, setTurns] = useState<Turn[]>(kept);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      abort.current?.abort();
    };
  }, []);

  // A question typed on the home page arrives here once.
  const started = useRef(false);
  useEffect(() => {
    if (first && !started.current && kept[0]?.question !== first) void ask(first);
    started.current = true;
  }, []);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setQ('');
    setError('');
    setBusy(text);
    const done = (t: Turn) => {
      kept = [t, ...kept].slice(0, 12);
      if (alive.current) setTurns(kept);
    };
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const sample = await Promise.race([use<Sample>('sample'), new Promise<null>((r) => setTimeout(() => r(null), 9000))]);
      if (!sample) throw { code: 'not_granted' };
      const turn = readAnswer(await sample.json(buildMessages(text, people, [...kept].reverse()), { signal: ctl.signal }), text);
      if (!turn) throw { code: 'unreadable' };
      done(turn);
    } catch (e) {
      const code = (e as { code?: string })?.code;
      const ready = preparedAnswer(text, people);
      if (ctl.signal.aborted) setQ(text);
      else if (ready) done(ready);
      else {
        setQ(text);
        setError(
          code === 'not_granted' || code === 'capability_disabled'
            ? 'Claude isn’t available on this page yet. Open it in Claude while signed in, and choose Allow when asked. The example questions work without it.'
            : code === 'rate_limited'
              ? 'Claude has reached your usage limit for now. Your question is still in the box, so you can try again shortly.'
              : 'That answer didn’t come through. Your question is still in the box, so you can try again.',
        );
      }
    }
    if (alive.current) setBusy(null);
  }

  return (
    <div className="stack" style={{ gap: 28 }}>
      <AskStage title="What would you like to know about our strengths?" q={q} setQ={setQ} busy={busy} onAsk={(x) => void ask(x)} onStop={() => abort.current?.abort()} />
      {error && <p className="error" role="alert">{error}</p>}
      <div aria-live="polite" className="stack" style={{ gap: 44 }}>
        {turns.map((t, i) => (
          <motion.section key={turns.length - i} className="stack" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <div className="stack" style={{ gap: 10 }}>
              <h2>{t.question}</h2>
              <p className="lede" style={{ maxWidth: '72ch', color: 'var(--navy)' }}>{t.answer}</p>
              {t.prepared && <p className="small muted">Claude wasn’t reachable from this page, so this is a prepared answer for the example question.</p>}
            </div>
            {t.cards.length > 0 && (
              <div className="board">
                {t.cards.map((c, j) => (
                  <div key={j} className={isWide(c) || t.cards.length === 1 ? 'wide' : ''}><Card spec={c} canSave /></div>
                ))}
              </div>
            )}
            {i === 0 && t.next.length > 0 && !busy && (
              <div className="chips">
                {t.next.map((n) => <button key={n} className="btn btn-glass follow" onClick={() => void ask(n)}>{n}</button>)}
              </div>
            )}
          </motion.section>
        ))}
      </div>
      <p className="small muted">
        Claude answers from names, roles, teams and top ten themes; email addresses aren’t sent. The cards are worked out by this page from the current results. Keep any card and it stays up to date on <Link href="/board">your dashboard</Link>.
      </p>
    </div>
  );
}

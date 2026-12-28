import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import GlassCard from '@/components/GlassCard';
import { useBoard } from '../lib/board';
import { useHub } from '../lib/data';
import type { CardSpec } from '../lib/cards';
import Card, { isWide } from './Card';

const STARTERS: CardSpec[] = [
  { title: 'Domain mix by team', kind: 'compare', by: 'team', depth: 5 },
  { title: 'Our domain balance', kind: 'domains', by: 'team', depth: 5 },
  { title: 'Most common themes', kind: 'themes', by: 'team', depth: 5, limit: 8 },
];

export default function BoardView() {
  const { cards, ready, kept, add, remove, move } = useBoard();
  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="spread">
        <div className="stack" style={{ gap: 8 }}>
          <h1>My dashboard</h1>
          <p className="lede">The cards you’ve kept. Each one is worked out again from the current results every time you open it.</p>
        </div>
        <Link href="/ask" className="btn btn-primary btn-lg"><Sparkles size={20} aria-hidden /> Ask for a new card</Link>
      </div>
      {!ready ? (
        <GlassCard className="pad"><p role="status">Loading your cards</p></GlassCard>
      ) : cards.length === 0 ? (
        <>
          <GlassCard className="pad spread">
            <div className="stack" style={{ gap: 6 }}>
              <h2>Start with these three</h2>
              <p>Or ask a question and keep the cards you like.</p>
            </div>
            <button className="btn btn-navy btn-lg" onClick={() => add3(add)}>Add all three</button>
          </GlassCard>
          <div className="board">{STARTERS.map((s) => <div key={s.title} className={isWide(s) ? 'wide' : ''}><Card spec={s} canSave /></div>)}</div>
        </>
      ) : (
        <div className="board">
          <AnimatePresence mode="popLayout">
            {cards.map((c, i) => (
              <motion.div key={c.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.4 }} className={isWide(c.spec) ? 'wide' : ''}>
                <Card
                  spec={c.spec}
                  actions={
                    <div className="card-tools">
                      <button aria-label={`Move ${c.spec.title} earlier`} disabled={i === 0} onClick={() => move(c.id, -1)}><ArrowLeft size={18} /></button>
                      <button aria-label={`Move ${c.spec.title} later`} disabled={i === cards.length - 1} onClick={() => move(c.id, 1)}><ArrowRight size={18} /></button>
                      <button aria-label={`Remove ${c.spec.title}`} onClick={() => remove(c.id)}><X size={18} /></button>
                    </div>
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      {ready && cards.length > 0 && (
        <p className="small muted">{kept ? 'Only you can see this dashboard. It saves by itself.' : 'These cards last until you close the page, because saving isn’t available in this view.'}</p>
      )}
    </div>
  );
}

function add3(add: (s: CardSpec) => void) {
  // One per tick, so each card gets its own place in the order.
  STARTERS.forEach((s, i) => setTimeout(() => add(s), i * 30));
}

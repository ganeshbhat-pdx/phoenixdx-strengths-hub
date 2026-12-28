// Each viewer's own dashboard: the cards they've kept, saved privately to their Claude account.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cleanCard, type CardSpec } from './cards';
import { use } from './data';

export interface Saved {
  id: string;
  at: number;
  spec: CardSpec;
}
interface Doc { id: string; data(): Record<string, unknown> }
interface Db {
  doc(path: string): { set(v: unknown): Promise<void>; delete(): Promise<void> };
  collection(path: string): { onSnapshot(ok: (s: { docs: Doc[] }) => void, err?: (e: unknown) => void): () => void };
}
interface Board {
  cards: Saved[];
  ready: boolean;
  /** False when cards only last until the page closes. */
  kept: boolean;
  add(spec: CardSpec): void;
  remove(id: string): void;
  move(id: string, by: -1 | 1): void;
}
const Ctx = createContext<Board>(null as unknown as Board);
export const useBoard = () => useContext(Ctx);

const read = (docs: Doc[]): Saved[] =>
  docs
    .map((d) => ({ id: d.id, at: Number(d.data().at) || 0, spec: cleanCard(d.data().spec) }))
    .filter((c): c is Saved => !!c.spec)
    .sort((a, b) => a.at - b.at);

export function BoardProvider({ children }: { children: ReactNode }) {
  const [cards, setCards] = useState<Saved[]>([]);
  const [ready, setReady] = useState(false);
  const [kept, setKept] = useState(false);
  const store = useRef<{ db: Db; path: string } | null>(null);

  useEffect(() => {
    let stop = () => {};
    let gone = false;
    const timer = setTimeout(() => setReady(true), 8000);
    (async () => {
      const [db, user] = await Promise.all([use<Db>('db'), use<{ id(): Promise<string> }>('user')]);
      const id = db && user ? await user.id().catch(() => null) : null;
      if (gone) return;
      if (!db || !id) return setReady(true);
      const path = `data/users/${id}`;
      stop = db.collection(path).onSnapshot(
        (s) => {
          store.current = { db, path };
          setKept(true);
          setCards(read(s.docs));
          setReady(true);
        },
        () => setReady(true),
      );
    })();
    return () => {
      gone = true;
      clearTimeout(timer);
      stop();
    };
  }, []);

  const put = useCallback((c: Saved) => {
    const s = store.current;
    s?.db.doc(`${s.path}/${c.id}`).set({ at: c.at, spec: c.spec }).catch(() => setKept(false));
  }, []);

  const value: Board = {
    cards, ready, kept,
    add(spec) {
      const c = { id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: Math.max(Date.now(), ...cards.map((x) => x.at + 1)), spec };
      setCards((x) => [...x, c]);
      put(c);
    },
    remove(id) {
      setCards((x) => x.filter((c) => c.id !== id));
      const s = store.current;
      s?.db.doc(`${s.path}/${id}`).delete().catch(() => setKept(false));
    },
    move(id, by) {
      const i = cards.findIndex((c) => c.id === id);
      const other = cards[i + by];
      if (i < 0 || !other) return;
      const a = { ...cards[i], at: other.at };
      const b = { ...other, at: cards[i].at };
      setCards((x) => x.map((c) => (c.id === a.id ? a : c.id === b.id ? b : c)).sort((p, q) => p.at - q.at));
      put(a);
      put(b);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const sameCard = (a: CardSpec, b: CardSpec) => JSON.stringify(cleanCard(a)) === JSON.stringify(cleanCard(b));

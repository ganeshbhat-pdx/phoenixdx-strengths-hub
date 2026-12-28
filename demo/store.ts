// The demo's "server": the made-up people plus whatever the viewer changes, kept in this browser only.
import { useSyncExternalStore } from 'react';
import { readEmployeeForm } from '../lib/employees';
import { parseReportPdf } from '../lib/parse';
import { applyResult, couldBe, type Result } from '../lib/cards';
import { readStaffList } from '../lib/folder';
import { orgChanges } from '../lib/org';
import type { Person } from '../lib/stats';
import { base, earlier } from './org';

export const VISITOR = { name: 'Alex Morgan', email: 'alex.morgan@example.com' };
export const ADMIN = { name: 'Sam Kim', email: 'sam.kim@example.com' };
const KEY = 'strengths-hub-demo-3';

type Card = Person & { history?: Result[] };
interface Saved {
  /** Email of whoever is signed in. */
  who: string | null;
  /** Cards added or changed; null means removed. */
  cards: Record<number, Card | null>;
  admins: string[];
}
interface State extends Saved {
  people: Card[];
}
const fresh: Saved = { who: null, cards: {}, admins: [ADMIN.email] };
let state: State = make(fresh);
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  if (saved?.cards && saved.admins) state = make(saved);
} catch {
  /* storage can be unavailable; start fresh */
}

function make(s: Saved): State {
  const start: Card[] = base.map((p) => ({ ...p, history: earlier[p.id] ?? [] }));
  const people = [...start.filter((p) => !(p.id in s.cards)), ...Object.values(s.cards).filter((c): c is Card => !!c)];
  return { ...s, people: people.sort((a, b) => a.name.localeCompare(b.name)) };
}
const subs = new Set<() => void>();
function set(change: Partial<Saved>) {
  const next: Saved = { who: state.who, cards: state.cards, admins: state.admins, ...change };
  state = make(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* fine without it */
  }
  subs.forEach((f) => f());
}
const put = (c: Card) => set({ cards: { ...state.cards, [c.id]: c } });
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
export const resetDemo = () => set(fresh);
export const signInAs = (email: string) => set({ who: email });
export const nameOf = (email: string) => (email === VISITOR.email ? VISITOR.name : (state.people.find((p) => p.email === email)?.name ?? email.split('@')[0]));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const bad = (error: string, status = 400) => json({ error }, status);
const dataUrl = (bytes: Uint8Array) => `data:image/jpeg;base64,${btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))}`;

async function api(path: string, method: string, body: unknown): Promise<Response> {
  const me = state.who ?? '';
  const isAdmin = state.admins.includes(me);
  if (path === '/api/auth/session') return set({ who: ADMIN.email }), json({ ok: true });
  if (path === '/api/auth/logout') return set({ who: null }), json({ ok: true });
  if (path === '/api/parse') {
    const file = (body as FormData).get('report') as File;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') return bad('That file isn’t a PDF.');
    // Long enough to see the liquid rise while the report is read.
    const [parsed] = await Promise.all([parseReportPdf(bytes).catch(() => null), new Promise((r) => setTimeout(r, 1500))]);
    if (!parsed || parsed.ranking.length < 5) return bad('We couldn’t find a ranked list of themes in that PDF. You can enter your top five by hand instead.', 422);
    return json(parsed);
  }
  if (path === '/api/access') {
    if (!isAdmin) return bad('Only admins can do that.', 403);
    const email = String(JSON.parse(String(body)).email).trim().toLowerCase();
    if (method === 'POST' && !email.endsWith('@example.com')) return bad('In this demo, use an address ending in @example.com.');
    if (method === 'DELETE' && (email === me || email === ADMIN.email)) return bad('That admin can’t be removed here.', 403);
    const rest = state.admins.filter((e) => e !== email);
    return set({ admins: method === 'POST' ? [...rest, email] : rest }), json({ ok: true });
  }
  if (path === '/api/org') {
    if (!isAdmin) return bad('Only admins can do that.', 403);
    const { changes } = orgChanges(readStaffList(JSON.parse(String(body)).csv), state.people);
    set({ cards: { ...state.cards, ...Object.fromEntries(changes.map((c) => [c.id, { ...state.people.find((p) => p.id === c.id)!, ...c }])) } });
    return json({ changed: changes.length });
  }
  const m = path.match(/^\/api\/employees(?:\/(\d+)(\/claim)?)?$/);
  if (m) {
    const card = m[1] ? state.people.find((p) => p.id === Number(m[1])) : undefined;
    if (m[2]) {
      if (!card || card.email || !couldBe(card.name, me)) return bad('That card couldn’t be linked to you. Ask an admin to add your email to it.', 403);
      return put({ ...card, email: me }), json({ id: card.id });
    }
    const own = !!card && card.email === me;
    if (card && !own && !isAdmin) return bad('You can only change your own card.', 403);
    if (method === 'DELETE') return set({ cards: { ...state.cards, [card!.id]: null } }), json({ ok: true });
    const form = body as FormData;
    const onBehalf = isAdmin && form.get('onBehalf') === '1';
    const input = await readEmployeeForm(form, method === 'POST', onBehalf || (!!card && !own));
    if (typeof input === 'string') return bad(input);
    const email = card ? (isAdmin ? input.email : card.email) : onBehalf ? input.email : me;
    if (email && state.people.some((p) => p.email === email && p.id !== card?.id)) return bad('Someone in the hub already has that email.', 409);
    const next: Result = { testDate: input.testDate, ranking: input.ranking ?? card!.ranking };
    const before: Result = { testDate: card?.testDate ?? null, ranking: card?.ranking ?? [] };
    const changed = !!input.report || next.ranking.join() !== before.ranking.join();
    const { now, log } = changed ? applyResult(before, card?.history ?? [], next) : { now: next, log: card?.history ?? [] };
    const id = card?.id ?? Math.max(base.length, ...Object.keys(state.cards).map(Number)) + 1;
    put({
      id,
      name: input.name,
      role: input.role,
      team: input.team,
      email,
      testDate: now.testDate,
      ranking: now.ranking,
      history: log,
      hasReport: false,
      photo: input.photo ? dataUrl(input.photo) : input.photo === null ? null : card?.photo,
      chapter: (isAdmin ? input.chapter : undefined) ?? card?.chapter ?? '',
      manager: (isAdmin ? input.manager : undefined) ?? card?.manager ?? '',
    });
    return json({ id });
  }
  return bad('Not part of the demo.', 404);
}

const realFetch = window.fetch.bind(window);
window.fetch = ((url: RequestInfo | URL, init?: RequestInit) =>
  typeof url === 'string' && url.startsWith('/api/') ? api(url, init?.method ?? 'GET', init?.body) : realFetch(url, init)) as typeof fetch;

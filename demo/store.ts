// The demo's "server": the 40 made-up people plus whatever the viewer adds, kept in this browser only.
import { useSyncExternalStore } from 'react';
import { demoPeople } from '../scripts/demo-people.mjs';
import { parseReportPdf } from '../lib/parse';
import { readEmployeeForm } from '../lib/employees';
import type { Person } from '../lib/stats';

export const VISITOR = { name: 'Alex Morgan', email: 'alex.morgan@example.com' };
const KEY = 'strengths-hub-demo';
const MY_ID = 41;
const base: Person[] = demoPeople().map((p, i) => ({ id: i + 1, ...p, hasReport: false }));

interface State {
  signedIn: boolean;
  mine: Person | null;
  people: Person[];
}
let state: State = { signedIn: false, mine: null, people: base };
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  if (saved) state = make(!!saved.signedIn, saved.mine ?? null);
} catch {
  /* storage can be unavailable; start fresh */
}

function make(signedIn: boolean, mine: Person | null): State {
  return { signedIn, mine, people: mine ? [...base, mine] : base };
}
const subs = new Set<() => void>();
function set(signedIn: boolean, mine: Person | null) {
  state = make(signedIn, mine);
  try {
    localStorage.setItem(KEY, JSON.stringify({ signedIn, mine }));
  } catch {
    /* fine without it */
  }
  subs.forEach((f) => f());
}
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
export const resetDemo = () => set(false, null);

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const bad = (error: string, status = 400) => json({ error }, status);

async function api(path: string, method: string, body: unknown): Promise<Response> {
  if (path === '/api/auth/session') return set(true, state.mine), json({ ok: true });
  if (path === '/api/auth/logout') return set(false, state.mine), json({ ok: true });
  if (path === '/api/parse') {
    const file = (body as FormData).get('report') as File;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') return bad('That file isn’t a PDF.');
    // Long enough to see the liquid rise while the report is read.
    const [parsed] = await Promise.all([parseReportPdf(bytes).catch(() => null), new Promise((r) => setTimeout(r, 1500))]);
    if (!parsed || parsed.ranking.length < 5) return bad('We couldn’t find a ranked list of themes in that PDF. You can enter your top five by hand instead.', 422);
    return json(parsed);
  }
  if (path.startsWith('/api/employees')) {
    if (method === 'DELETE') return set(true, null), json({ ok: true });
    const input = await readEmployeeForm(body as FormData, method === 'POST');
    if (typeof input === 'string') return bad(input);
    const { report: _report, ...rest } = input;
    set(true, { id: MY_ID, ...rest, email: rest.email || VISITOR.email, ranking: rest.ranking ?? state.mine!.ranking, hasReport: false });
    return json({ id: MY_ID });
  }
  return bad('Not part of the demo.', 404);
}

const realFetch = window.fetch.bind(window);
window.fetch = ((url: RequestInfo | URL, init?: RequestInit) =>
  typeof url === 'string' && url.startsWith('/api/') ? api(url, init?.method ?? 'GET', init?.body) : realFetch(url, init)) as typeof fetch;

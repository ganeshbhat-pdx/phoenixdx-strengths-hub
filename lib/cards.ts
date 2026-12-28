// Who a card belongs to, what it still needs, and how reports are matched to people.
// Shared by the server, the screens and the demo, so all three always agree.
import type { Person } from './stats';

/** Where Gallup's own help pages send people to start the assessment. An access code is needed. */
export const ASSESSMENT_URL = 'https://my.gallup.com/_Home/RedeemAccessCode';

export type Detail = 'email' | 'role' | 'team' | 'testDate';
export const DETAIL_LABEL: Record<Detail, string> = { email: 'email', role: 'role', team: 'team', testDate: 'test date' };

/** Details a card is still waiting for. */
export function missing(p: { email: string; role: string; team: string; testDate: string | null }): Detail[] {
  return (Object.keys(DETAIL_LABEL) as Detail[]).filter((k) => !p[k]);
}

/** "role", "role and team", "email, role and team" */
export function listOf(words: string[]): string {
  return words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
export const missingText = (p: Parameters<typeof missing>[0]) => listOf(missing(p).map((k) => DETAIL_LABEL[k]));

export const jobLine = (p: { role: string; team: string }) => [p.role, p.team].filter(Boolean).join(' · ') || 'Role not added yet';

const letters = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z ]+/g, '');
const words = (name: string) => letters(name.replace(/[-.]/g, ' ')).split(/\s+/).filter(Boolean);
export const sameName = (a: string, b: string) => !!a.trim() && words(a).join('') === words(b).join('');

/** The usual ways a company builds an address from a name. */
const PATTERNS: ((f: string, l: string) => string)[] = [(f, l) => `${f}.${l}`, (f, l) => `${f}${l}`, (f, l) => `${f[0]}${l}`, (f, l) => `${f[0]}.${l}`, (f, l) => `${f}_${l}`];
function ends(name: string): [string, string] | null {
  const w = words(name);
  return w.length > 1 ? [w[0], w[w.length - 1]] : null;
}

/**
 * Could this confirmed address belong to the person named on a card that has no email yet?
 * Compares with the address, never a typed-in name, because only the address has been checked.
 */
export function couldBe(name: string, email: string): boolean {
  const n = ends(name);
  const local = email.toLowerCase().split('@')[0];
  return !!n && PATTERNS.some((p) => p(...n) === local);
}

/** Works out a likely address for a new name from the addresses already in the hub. */
export function suggestEmail(name: string, known: { name: string; email: string }[]): string {
  const n = ends(name);
  if (!n) return '';
  const votes = new Map<string, number>();
  for (const k of known) {
    const e = ends(k.name);
    const [local, domain] = k.email.toLowerCase().split('@');
    const i = e && domain ? PATTERNS.findIndex((p) => p(...e) === local) : -1;
    if (i >= 0) votes.set(`${i}@${domain}`, (votes.get(`${i}@${domain}`) ?? 0) + 1);
  }
  const best = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!best) return '';
  const at = best.indexOf('@');
  return PATTERNS[Number(best.slice(0, at))](...n) + best.slice(at);
}

/** A card with no email that looks like it was made for this signed-in person. */
export function cardWaitingFor(email: string, people: Person[]): Person | null {
  return people.find((p) => !p.email && couldBe(p.name, email)) ?? null;
}

// ---------- Results over time ----------

export interface Result {
  testDate: string | null;
  ranking: string[];
}

export const RETAKE_YEARS = 4;

/** True once a result is more than four years old. */
export function retakeDue(testDate: string | null, today = new Date()): boolean {
  if (!testDate) return false;
  const limit = new Date(Date.UTC(today.getFullYear() - RETAKE_YEARS, today.getMonth(), today.getDate())).toISOString().slice(0, 10);
  return testDate < limit;
}

/**
 * Adds a result to a card. A newer one becomes current and the old one goes into the log; an older one goes
 * straight into the log. The same date, or the same themes, is a correction and replaces what was there.
 */
export function applyResult<R extends Result>(now: R, log: R[], next: R): { now: R; log: R[] } {
  const same = now.ranking.join() === next.ranking.join() || now.testDate === next.testDate || !now.ranking.length;
  if (same) return { now: next, log };
  const add = (r: R) => [...log.filter((x) => x.testDate !== r.testDate), r].sort((a, b) => (b.testDate ?? '').localeCompare(a.testDate ?? ''));
  if (next.testDate && now.testDate && next.testDate < now.testDate) return { now, log: add(next) };
  return { now: next, log: add(now) };
}

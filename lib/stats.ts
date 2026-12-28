// Pure metric helpers, shared by the hub, the profile pages and the constellation.
// All measures are descriptive: they say where themes sit, never which theme is "better".
import { DOMAINS, THEMES, findTheme, type DomainId } from './strengths';

export interface Person {
  id: number;
  name: string;
  email: string;
  role: string;
  team: string;
  testDate: string | null;
  ranking: string[];
  hasReport?: boolean;
  /** Address of the profile photo, when there is one. */
  photo?: string | null;
  /** The craft they belong to, such as "Dev: Mobile". Everything before the colon groups related chapters. */
  chapter?: string;
  /** Email of the person they report to. */
  manager?: string;
}

export const TOP = 5;

export function topN(p: Person, n = TOP): string[] {
  return p.ranking.slice(0, n);
}

/** 1-based rank of a theme for a person, or null when the report doesn't reach it. */
export function rankOf(p: Person, themeName: string): number | null {
  const i = p.ranking.indexOf(themeName);
  return i === -1 ? null : i + 1;
}

export type DomainMix = Record<DomainId, number>;

function emptyMix(): DomainMix {
  return { executing: 0, influencing: 0, relationship: 0, strategic: 0 };
}

/**
 * How a person's strongest themes spread across the four domains, as shares that add to 1.
 * Uses the top ten (or as many as the report holds), weighted so rank 1 counts most.
 */
export function personDomainMix(p: Person): DomainMix {
  const mix = emptyMix();
  const top = p.ranking.slice(0, 10);
  let total = 0;
  top.forEach((name, i) => {
    const t = findTheme(name);
    if (!t) return;
    const w = top.length - i;
    mix[t.domain] += w;
    total += w;
  });
  if (total > 0) for (const k of Object.keys(mix) as DomainId[]) mix[k] /= total;
  return mix;
}

export function leadDomain(p: Person): DomainId {
  const mix = personDomainMix(p);
  return (Object.keys(mix) as DomainId[]).reduce((a, b) => (mix[b] > mix[a] ? b : a));
}

/** Average domain mix for a group of people. */
export function groupDomainMix(people: Person[]): DomainMix {
  const mix = emptyMix();
  if (!people.length) return mix;
  for (const p of people) {
    const m = personDomainMix(p);
    for (const k of Object.keys(mix) as DomainId[]) mix[k] += m[k];
  }
  for (const k of Object.keys(mix) as DomainId[]) mix[k] /= people.length;
  return mix;
}

export interface ThemeCount {
  theme: string;
  count: number;
  share: number; // of the people in the group
  people: Person[];
}

/** How many people hold each theme in their top N, most common first. */
export function themeCounts(people: Person[], n = TOP): ThemeCount[] {
  const out = THEMES.map((t) => {
    const holders = people.filter((p) => topN(p, n).includes(t.name));
    return { theme: t.name, count: holders.length, share: people.length ? holders.length / people.length : 0, people: holders };
  });
  return out.sort((a, b) => b.count - a.count || a.theme.localeCompare(b.theme));
}

export interface Signature {
  theme: string;
  groupShare: number;
  companyShare: number;
  lift: number; // groupShare - companyShare
  count: number;
}

/** Themes that show up more often in this group's top N than across the whole company. */
export function signatureThemes(group: Person[], everyone: Person[], n = TOP, limit = 5): Signature[] {
  const company = new Map(themeCounts(everyone, n).map((c) => [c.theme, c.share]));
  return themeCounts(group, n)
    .filter((c) => c.count > 0)
    .map((c) => ({
      theme: c.theme,
      groupShare: c.share,
      companyShare: company.get(c.theme) ?? 0,
      lift: c.share - (company.get(c.theme) ?? 0),
      count: c.count,
    }))
    .sort((a, b) => b.lift - a.lift || b.count - a.count)
    .slice(0, limit);
}

export function groupBy(people: Person[], key: 'team' | 'role' | 'chapter'): Map<string, Person[]> {
  const m = new Map<string, Person[]>();
  for (const p of people) {
    const k = p[key]?.trim() || 'Not set';
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(p);
  }
  return new Map([...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])));
}

/** Overlap between two people's top N themes. */
export function sharedTop(a: Person, b: Person, n = TOP): string[] {
  const bt = new Set(topN(b, n));
  return topN(a, n).filter((t) => bt.has(t));
}

/**
 * Similarity from 0 to 1 using rank-weighted overlap of each person's top ten.
 * A theme both people hold high counts more than one they both hold low.
 */
export function similarity(a: Person, b: Person): number {
  const n = Math.min(10, a.ranking.length, b.ranking.length);
  if (!n) return 0;
  const wa = new Map(a.ranking.slice(0, n).map((t, i) => [t, n - i]));
  let num = 0;
  let den = 0;
  b.ranking.slice(0, n).forEach((t, i) => {
    const w = n - i;
    den += w;
    const other = wa.get(t);
    if (other) num += Math.min(other, w);
  });
  return den ? num / den : 0;
}

export interface Pair {
  a: Person;
  b: Person;
  score: number;
  shared: string[];
}

export function closestPairs(people: Person[], limit = 12): Pair[] {
  const pairs: Pair[] = [];
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const a = people[i];
      const b = people[j];
      pairs.push({ a, b, score: similarity(a, b), shared: sharedTop(a, b) });
    }
  }
  return pairs.sort((x, y) => y.score - x.score || y.shared.length - x.shared.length).slice(0, limit);
}

export function mostSimilarTo(p: Person, people: Person[], limit = 4): Pair[] {
  return people
    .filter((o) => o.id !== p.id)
    .map((o) => ({ a: p, b: o, score: similarity(p, o), shared: sharedTop(p, o) }))
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}

/** People ordered by how strongly a domain features in their top themes. */
export function sortByDomain(people: Person[], d: DomainId): { person: Person; share: number; themes: string[] }[] {
  return people
    .map((p) => ({
      person: p,
      share: personDomainMix(p)[d],
      themes: topN(p, 10).filter((t) => findTheme(t)?.domain === d),
    }))
    .sort((a, b) => b.share - a.share || a.person.name.localeCompare(b.person.name));
}

/** People ordered by where a theme sits in their ranking. */
export function sortByTheme(people: Person[], themeName: string): { person: Person; rank: number | null }[] {
  return people
    .map((p) => ({ person: p, rank: rankOf(p, themeName) }))
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.person.name.localeCompare(b.person.name));
}

export function percent(x: number): string {
  return `${Math.round(x * 100)}%`;
}

export const DOMAIN_ORDER: DomainId[] = DOMAINS.map((d) => d.id);

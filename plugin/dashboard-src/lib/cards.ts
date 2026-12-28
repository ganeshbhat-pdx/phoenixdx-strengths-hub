// A dashboard card is a small description of what to show, never the numbers themselves.
// The page works the numbers out from the current Drive data each time, so saved cards stay live.
import { leadDomain, personDomainMix, topN, type Person } from '@/lib/stats';
import { DOMAINS, findTheme, type DomainId } from '@/lib/strengths';

export const KINDS = ['domains', 'themes', 'gaps', 'people', 'compare', 'heatmap', 'signature', 'pairs'] as const;
export type CardKind = (typeof KINDS)[number];

export interface CardFilter {
  teams?: string[];
  roles?: string[];
  people?: string[];
  /** People holding any of these themes. */
  themes?: string[];
  /** People whose strongest domain is this one. */
  leadDomain?: DomainId;
}

export interface CardSpec {
  title: string;
  kind: CardKind;
  filter?: CardFilter;
  depth?: 5 | 10;
  by?: 'team' | 'role';
  limit?: number;
  /** For kind "people": sort by how much of this domain sits in each person's top ten. */
  sortDomain?: DomainId;
}

const strings = (v: unknown): string[] | undefined => {
  if (!Array.isArray(v)) return undefined;
  const out = v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').slice(0, 60);
  return out.length ? out : undefined;
};
const domainOf = (v: unknown) => DOMAINS.find((d) => d.id === v)?.id;

/** Checks a card from Claude, storage or the page's settings. Returns null when it can't be shown. */
export function cleanCard(raw: unknown): CardSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.title !== 'string' || !c.title.trim() || !KINDS.includes(c.kind as CardKind)) return null;
  const f = (c.filter && typeof c.filter === 'object' ? c.filter : {}) as Record<string, unknown>;
  const themes = strings(f.themes)?.map((t) => findTheme(t)?.name).filter((t): t is string => !!t);
  const filter: CardFilter = JSON.parse(
    JSON.stringify({ teams: strings(f.teams), roles: strings(f.roles), people: strings(f.people), themes: themes?.length ? themes : undefined, leadDomain: domainOf(f.leadDomain) }),
  );
  const limit = Number(c.limit);
  return JSON.parse(
    JSON.stringify({
      title: c.title.trim().slice(0, 90),
      kind: c.kind,
      filter: Object.keys(filter).length ? filter : undefined,
      depth: c.depth === 10 ? 10 : 5,
      by: c.by === 'role' ? 'role' : 'team',
      limit: Number.isInteger(limit) && limit > 0 ? Math.min(limit, 40) : undefined,
      sortDomain: domainOf(c.sortDomain),
    }),
  );
}

const has = (list: string[], v: string) => list.some((x) => x.trim().toLowerCase() === v.trim().toLowerCase());

export function applyFilter(people: Person[], f: CardFilter = {}, depth = 5): Person[] {
  return people.filter(
    (p) =>
      (!f.teams || has(f.teams, p.team)) &&
      (!f.roles || has(f.roles, p.role)) &&
      (!f.people || has(f.people, p.name)) &&
      (!f.themes || f.themes.some((t) => topN(p, depth).includes(t))) &&
      (!f.leadDomain || leadDomain(p) === f.leadDomain),
  );
}

export function sortPeople(people: Person[], spec: CardSpec): Person[] {
  const themes = spec.filter?.themes;
  const best = (p: Person) => Math.min(99, ...(themes ?? []).map((t) => p.ranking.indexOf(t)).filter((i) => i >= 0));
  return [...people].sort((a, b) =>
    spec.sortDomain
      ? personDomainMix(b)[spec.sortDomain] - personDomainMix(a)[spec.sortDomain] || a.name.localeCompare(b.name)
      : best(a) - best(b) || a.name.localeCompare(b.name),
  );
}

/** One line under a card's title saying who it covers. */
export function scopeText(spec: CardSpec, n: number): string {
  const f = spec.filter ?? {};
  const bits = [
    f.teams?.join(', '),
    f.roles?.join(', '),
    f.themes && `${f.themes.join(' or ')} in top ${spec.depth === 10 ? 'ten' : 'five'}`,
    f.leadDomain && `leads with ${DOMAINS.find((d) => d.id === f.leadDomain)!.name}`,
  ].filter(Boolean);
  const who = `${n} ${n === 1 ? 'person' : 'people'}`;
  return bits.length ? `${bits.join(' · ')} · ${who}` : f.people ? who : `Whole company · ${who}`;
}

// The org chart: who reports to whom, which chapter they're in, and plain-English questions about both.
import { DOMAINS, THEMES, type DomainId } from './strengths';
import { groupBy, personDomainMix, leadDomain, type Person } from './stats';
import { sameName } from './cards';
import type { StaffRow } from './folder';

export const reportsOf = (p: Person, people: Person[]) => (p.email ? people.filter((x) => x.manager === p.email && x.id !== p.id) : []);

/** Everyone below someone in the org chart, however many levels down. */
export function everyoneUnder(p: Person, people: Person[]): Person[] {
  const seen = new Set([p.id]);
  const out: Person[] = [];
  const walk = (m: Person) =>
    reportsOf(m, people).forEach((r) => {
      if (seen.has(r.id)) return;
      seen.add(r.id);
      out.push(r);
      walk(r);
    });
  walk(p);
  return out;
}

/** People at the top: they have reports, and no manager in the hub. */
export function topOfChart(people: Person[]): Person[] {
  const emails = new Set(people.map((p) => p.email).filter(Boolean));
  return people.filter((p) => (!p.manager || !emails.has(p.manager)) && reportsOf(p, people).length);
}

export interface OrgChange {
  id: number;
  name: string;
  email: string;
  role: string;
  team: string;
  chapter: string;
  manager: string;
}

/** Works out what a staff list or org chart file would change. Blank cells never wipe what a card already has. */
export function orgChanges(rows: StaffRow[], people: Person[]): { changes: OrgChange[]; same: number; unknown: string[] } {
  const find = (who: string) => people.find((p) => p.email && p.email === who.toLowerCase()) ?? people.find((p) => sameName(p.name, who));
  const emailOf = (who: string) => (who.includes('@') ? who.toLowerCase() : rows.find((r) => r.email && sameName(r.name, who))?.email || find(who)?.email || '');
  const changes: OrgChange[] = [];
  const unknown: string[] = [];
  let same = 0;
  for (const r of rows) {
    const p = (r.email && find(r.email)) || find(r.name);
    if (!p) {
      unknown.push(r.name);
      continue;
    }
    const next = { id: p.id, name: p.name, email: p.email || r.email, role: r.role || p.role, team: r.team || p.team, chapter: r.chapter || p.chapter || '', manager: (r.manager && emailOf(r.manager)) || p.manager || '' };
    if (next.email === p.email && next.role === p.role && next.team === p.team && next.chapter === (p.chapter ?? '') && next.manager === (p.manager ?? '')) same++;
    else changes.push(next);
  }
  return { changes, same, unknown };
}

export interface Answer {
  title: string;
  people: Person[];
  /** How to split the breakdown, when the question covers more than one group. */
  by: 'chapter' | 'team' | null;
}

const SAME: Record<string, string> = { devs: 'dev', developer: 'dev', developers: 'dev', development: 'dev', engineering: 'dev', designers: 'design', designer: 'design', hr: 'people', bosses: 'leadership', leaders: 'leadership', frontend: 'front', backend: 'back' };
const SKIP = new Set('show me the a an of in on for to and or with who what which is are has have breakdown break down chapter chapters team teams role roles strength strengths theme themes our us my we all everyone everybody give list how do does can you see look at across by mix end reports report reporting under s'.split(' '));
const tidy = (s: string) => s.toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z\- ]+/g, ' ').split(/\s+/).filter(Boolean).map((w) => SAME[w] ?? w);

/** Answers questions such as "show me the dev chapters breakdown" or "who has Strategic in Sales". */
export function ask(question: string, people: Person[]): Answer | null {
  const all = tidy(question);
  let left = all.filter((w) => !SKIP.has(w));
  let group = people;
  let by: Answer['by'] = null;
  const title: string[] = [];

  // Themes and domains
  const has: string[] = [];
  let lead: DomainId | null = null;
  for (const t of THEMES) {
    const w = t.name.toLowerCase();
    if (left.includes(w)) {
      has.push(t.name);
      left = left.filter((x) => x !== w);
    }
  }
  for (const d of DOMAINS) {
    const w = d.name.toLowerCase().split(' ')[0];
    if (left.includes(w) && !has.length) {
      lead = d.id;
      left = left.filter((x) => x !== w && x !== 'building' && x !== 'thinking');
    }
  }

  // Someone's reports: "Ava's team", "who reports to Ava Walker"
  const boss = people.filter((p) => reportsOf(p, people).length).find((p) => {
    const [first, ...rest] = tidy(p.name);
    return left.includes(first) && (!left.some((w) => rest.includes(w)) ? people.filter((x) => tidy(x.name)[0] === first).length === 1 : true);
  });
  if (boss) {
    group = everyoneUnder(boss, people);
    title.push(`Everyone under ${boss.name}`);
    by = new Set(group.map((p) => p.chapter)).size > 1 ? 'chapter' : null;
    left = left.filter((w) => !tidy(boss.name).includes(w));
  }

  // Chapters first, then teams, then roles, unless the question names one
  const wants = all.includes('team') || all.includes('teams') ? (['team', 'chapter', 'role'] as const) : all.includes('role') || all.includes('roles') ? (['role', 'chapter', 'team'] as const) : (['chapter', 'team', 'role'] as const);
  if (left.length)
    for (const key of wants) {
      const names = [...groupBy(people.filter((p) => p[key]), key).keys()].filter((n) => {
        const w = tidy(n);
        return left.some((x) => w.includes(x));
      });
      // "dev front end" should land on one chapter, not every dev chapter
      const score = (n: string) => left.filter((x) => tidy(n).includes(x)).length;
      const best = Math.max(0, ...names.map(score));
      const hit = names.filter((n) => score(n) === best);
      if (!hit.length) continue;
      group = group.filter((p) => hit.includes(p[key] ?? ''));
      title.push(hit.length === 1 ? hit[0] : key === 'chapter' ? `${hit[0].split(':')[0]} chapters` : hit.join(', '));
      by = key === 'role' ? 'team' : hit.length > 1 ? key : null;
      left = left.filter((x) => !hit.some((n) => tidy(n).includes(x)));
      break;
    }
  else if (!boss && !has.length && !lead) {
    if (!all.some((w) => /^(chapter|team)s?$/.test(w))) return null;
    by = all.some((w) => /^chapters?$/.test(w)) ? 'chapter' : 'team';
    title.push(by === 'chapter' ? 'All chapters' : 'All teams');
  }
  // Words nobody understands mean the answer would be a guess
  if (left.length && !title.length && !has.length && !lead) return null;

  if (has.length) {
    group = group.filter((p) => has.every((t) => p.ranking.slice(0, 10).includes(t)));
    title.push(`${has.join(' and ')} in their top ten`);
  }
  if (lead) {
    const d = lead;
    group = group.filter((p) => leadDomain(p) === d).sort((a, b) => personDomainMix(b)[d] - personDomainMix(a)[d]);
    title.push(`Lead with ${DOMAINS.find((x) => x.id === d)!.name}`);
  }
  return { title: title.join(' · '), people: group, by };
}

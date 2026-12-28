// The same made-up people as the website's scripts/seed-demo.mjs (same generator, same seed),
// so the two demos can be compared like for like. Nobody here is real.
import type { Person } from '@/lib/stats';
import { DOMAINS, THEMES, type DomainId } from '@/lib/strengths';

const TEAMS: { team: string; roles: string[]; bias: Partial<Record<DomainId, number>> }[] = [
  { team: 'OutSystems Delivery', roles: ['Senior Developer', 'Developer', 'Tech Lead', 'Graduate Developer'], bias: { executing: 1.6, strategic: 1.4 } },
  { team: 'Design', roles: ['UX Designer', 'Product Designer', 'Design Lead'], bias: { strategic: 1.5, relationship: 1.5 } },
  { team: 'Sales & Presales', roles: ['Account Executive', 'Presales Consultant', 'Sales Director'], bias: { influencing: 2.0, relationship: 1.2 } },
  { team: 'Data & AI', roles: ['Data Engineer', 'AI Engineer', 'Data Scientist'], bias: { strategic: 2.0, executing: 1.2 } },
  { team: 'People & Culture', roles: ['People Partner', 'Talent Lead', 'HR Coordinator'], bias: { relationship: 2.0, influencing: 1.1 } },
  { team: 'Leadership', roles: ['Managing Director', 'Head of Delivery', 'Chief Technology Officer'], bias: { influencing: 1.6, strategic: 1.4 } },
  { team: 'Project Management', roles: ['Project Manager', 'Delivery Manager', 'Scrum Master'], bias: { executing: 1.8, relationship: 1.2 } },
];
const FIRST = ['Ava', 'Noah', 'Mia', 'Leo', 'Isla', 'Kai', 'Zara', 'Eli', 'Priya', 'Arjun', 'Mei', 'Tomas', 'Grace', 'Omar', 'Lucy', 'Hamish', 'Sofia', 'Ravi', 'Chloe', 'Jack', 'Amelia', 'Finn', 'Nina', 'Theo', 'Hana', 'Sam', 'Ruby', 'Max', 'Layla', 'Oscar', 'Ivy', 'Felix', 'Anika', 'Ben', 'Elena', 'Jun', 'Maya', 'Liam', 'Tara', 'Ethan'];
const LAST = ['Walker', 'Nguyen', 'Patel', 'Rossi', 'Kim', 'Fraser', 'Singh', 'Brown', 'Tanaka', 'Murphy', 'Chen', 'Silva', 'Taylor', 'Haddad', 'Wilson', 'Kaur', 'Novak', 'Clarke', 'Ahmed', 'Lee'];

export function demoPeople(): Person[] {
  let seed = 20261217;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  // The seed script lists themes domain by domain, which is the order of THEMES.
  const all = DOMAINS.flatMap((d) => THEMES.filter((t) => t.domain === d.id));
  const used = new Set<string>();
  return FIRST.map((first, i) => {
    const t = TEAMS[i % TEAMS.length];
    let last = LAST[Math.floor(rnd() * LAST.length)];
    while (used.has(first + last)) last = LAST[Math.floor(rnd() * LAST.length)];
    used.add(first + last);
    const role = t.roles[Math.floor(rnd() * t.roles.length)];
    const testDate = new Date(Date.UTC(2023, 0, 1) + Math.floor(rnd() * 1400) * 86400000).toISOString().slice(0, 10);
    const ranking = all
      .map((x) => ({ n: x.name, s: rnd() * (t.bias[x.domain] ?? 1) }))
      .sort((a, b) => b.s - a.s)
      .map((x) => x.n);
    return {
      id: i + 1,
      name: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      role,
      team: t.team,
      testDate,
      ranking: rnd() < 0.15 ? ranking.slice(0, 5) : ranking,
    };
  });
}

/** Made-up reports for the "drop a report in the folder" demo, as the text Drive returns for a PDF. */
export const ARRIVALS = [
  { file: 'Jordan Ellis - CliftonStrengths.pdf', role: 'Product Designer', team: 'Design', header: 'JORDAN ELLIS | 12-18-2026', top: ['Ideation', 'Empathy', 'Futuristic', 'Individualization', 'Learner'] },
  { file: 'Casey Morgan - CliftonStrengths.pdf', role: 'Account Executive', team: 'Sales & Presales', header: 'CASEY MORGAN | 12-20-2026', top: ['Woo', 'Communication', 'Positivity', 'Activator', 'Achiever'] },
  { file: 'Alex Moreau - CliftonStrengths.pdf', role: 'Head of Delivery', team: 'Leadership', header: 'ALEX MOREAU | 12-22-2026', top: ['Strategic', 'Command', 'Responsibility', 'Relator', 'Focus'] },
].map((a) => {
  const rest = THEMES.map((t) => t.name).filter((n) => !a.top.includes(n));
  // A fixed shuffle, so the demo is the same every time.
  const order = rest.map((n, i) => ({ n, k: (i * 17 + a.file.length * 7) % rest.length })).sort((x, y) => x.k - y.k || x.n.localeCompare(y.n));
  return { ...a, text: [a.header, ...[...a.top, ...order.map((o) => o.n)].map((n, i) => `${i + 1}. ${n}`)].join('\n') };
});

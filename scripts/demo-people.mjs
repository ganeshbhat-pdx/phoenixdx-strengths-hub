// The made-up people behind every demo of the hub. Always produces the same 40 people, so
// the seeded site, the standalone demo and any other demo show identical results.
// Everyone here is fictional and uses an @example.com address.

const THEMES = {
  executing: ['Achiever', 'Arranger', 'Belief', 'Consistency', 'Deliberative', 'Discipline', 'Focus', 'Responsibility', 'Restorative'],
  influencing: ['Activator', 'Command', 'Communication', 'Competition', 'Maximizer', 'Self-Assurance', 'Significance', 'Woo'],
  relationship: ['Adaptability', 'Connectedness', 'Developer', 'Empathy', 'Harmony', 'Includer', 'Individualization', 'Positivity', 'Relator'],
  strategic: ['Analytical', 'Context', 'Futuristic', 'Ideation', 'Input', 'Intellection', 'Learner', 'Strategic'],
};
const ALL = Object.values(THEMES).flat();

let seed = 20261217;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

const TEAMS = [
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

function ranking(bias) {
  const scored = ALL.map((t) => {
    const d = Object.keys(THEMES).find((k) => THEMES[k].includes(t));
    return { t, s: rnd() * (bias[d] ?? 1) };
  });
  return scored.sort((a, b) => b.s - a.s).map((x) => x.t);
}

/** 40 fictional people: { name, email, role, team, testDate, ranking }. */
export function demoPeople() {
  seed = 20261217;
  const used = new Set();
  return FIRST.map((first, i) => {
    const t = TEAMS[i % TEAMS.length];
    let last = LAST[Math.floor(rnd() * LAST.length)];
    while (used.has(first + last)) last = LAST[Math.floor(rnd() * LAST.length)];
    used.add(first + last);
    const role = t.roles[Math.floor(rnd() * t.roles.length)];
    const testDate = new Date(Date.UTC(2023, 0, 1) + Math.floor(rnd() * 1400) * 86400000).toISOString().slice(0, 10);
    const r = ranking(t.bias);
    return { name: `${first} ${last}`, email: `${first}.${last}@example.com`.toLowerCase(), role, team: t.team, testDate, ranking: rnd() < 0.15 ? r.slice(0, 5) : r };
  });
}

// Fills the hub with ~40 fictional people so you can see it working.
// Usage: npm run seed:demo        (adds demo people and a demo login)
//        npm run reset:demo       (removes the demo people and the demo login only)
// Needs DATABASE_URL.
// Everyone here is made up and uses @example.com addresses. Don't seed a live company hub.
import postgres from 'postgres';
import bcrypt from 'bcryptjs';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL first (see .env.example).');
  process.exit(1);
}
const sql = postgres(url, { ssl: /@(localhost|127\.0\.0\.1)[:/]/.test(url) ? false : 'require', prepare: !/:6543\//.test(url), onnotice: () => {} });

// Same tables as lib/db.ts creates (kept in step by hand).
await sql.unsafe(`
  CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
  CREATE TABLE IF NOT EXISTS employees (id SERIAL PRIMARY KEY, user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', role TEXT NOT NULL DEFAULT '', team TEXT NOT NULL DEFAULT '', test_date TEXT,
    ranking JSONB NOT NULL, report_file TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
  ALTER TABLE users ENABLE ROW LEVEL SECURITY;
  ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
`);
await sql`DELETE FROM employees WHERE email LIKE '%@example.com'`;
await sql`DELETE FROM users WHERE email LIKE '%@example.com'`;
if (process.argv.includes('--clear')) {
  console.log('Removed demo people and the demo login.');
  await sql.end();
  process.exit(0);
}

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

const used = new Set();
for (let i = 0; i < FIRST.length; i++) {
  const t = TEAMS[i % TEAMS.length];
  const first = FIRST[i];
  let last = LAST[Math.floor(rnd() * LAST.length)];
  while (used.has(first + last)) last = LAST[Math.floor(rnd() * LAST.length)];
  used.add(first + last);
  const role = t.roles[Math.floor(rnd() * t.roles.length)];
  const day = new Date(Date.UTC(2023, 0, 1) + Math.floor(rnd() * 1400) * 86400000).toISOString().slice(0, 10);
  const r = ranking(t.bias);
  const ranking_ = rnd() < 0.15 ? r.slice(0, 5) : r;
  await sql`INSERT INTO employees (name, email, role, team, test_date, ranking)
    VALUES (${`${first} ${last}`}, ${`${first}.${last}@example.com`.toLowerCase()}, ${role}, ${t.team}, ${day}, ${sql.json(ranking_)})`;
}

const hash = bcrypt.hashSync('strengths-demo', 10);
await sql`INSERT INTO users (email, name, password_hash, is_admin) VALUES ('demo@example.com', 'Demo Viewer', ${hash}, TRUE)`;
console.log(`Added ${FIRST.length} demo people. Sign in as demo@example.com / strengths-demo`);
await sql.end();

// Fills the hub with ~40 fictional people so you can see it working.
// Usage: npm run seed:demo        (adds demo people and a demo login)
//        npm run reset:demo       (removes the demo people and the demo login only)
// Everyone here is made up and uses @example.com addresses.
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.env.DATA_DIR ?? 'data');
fs.mkdirSync(path.join(DATA_DIR, 'reports'), { recursive: true });
const db = new Database(path.join(DATA_DIR, 'hub.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
    password_hash TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS employees (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', role TEXT NOT NULL DEFAULT '', team TEXT NOT NULL DEFAULT '', test_date TEXT,
    ranking TEXT NOT NULL, report_file TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
`);

const DEMO = "email LIKE '%@example.com'";
db.prepare(`DELETE FROM employees WHERE ${DEMO}`).run();
db.prepare(`DELETE FROM users WHERE ${DEMO}`).run();
if (process.argv.includes('--clear')) {
  console.log('Removed demo people and the demo login.');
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

const insert = db.prepare('INSERT INTO employees (name, email, role, team, test_date, ranking) VALUES (?, ?, ?, ?, ?, ?)');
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
  insert.run(`${first} ${last}`, `${first}.${last}@example.com`.toLowerCase(), role, t.team, day, JSON.stringify(rnd() < 0.15 ? r.slice(0, 5) : r));
}

const hash = bcrypt.hashSync('strengths-demo', 10);
db.prepare('INSERT INTO users (email, name, password_hash, is_admin) VALUES (?, ?, ?, 1)').run('demo@example.com', 'Demo Viewer', hash);
console.log(`Added ${FIRST.length} demo people. Sign in as demo@example.com / strengths-demo`);

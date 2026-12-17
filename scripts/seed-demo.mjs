// Fills the hub with ~40 fictional people so you can see it working.
// Usage (with the Firebase emulators running, see README):
//   npm run seed:demo     adds 40 demo people
//   npm run reset:demo    removes them again
// Everyone here is made up and uses @example.com addresses.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

// Only ever against the local emulators, never the live company hub.
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error('Refusing to seed without FIRESTORE_EMULATOR_HOST. Start the emulators first (see README).');
  process.exit(1);
}
const db = getFirestore(initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'demo-strengths-hub' }));

const demo = await db.collection('employees').get();
const batch0 = db.batch();
for (const d of demo.docs) if (String(d.get('email')).endsWith('@example.com')) batch0.delete(d.ref);
await batch0.commit();
if (process.argv.includes('--clear')) {
  console.log('Removed demo people.');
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
const counters = db.collection('meta').doc('counters');
let next = ((await counters.get()).get('employees') ?? 0) + 1;
const batch = db.batch();
for (let i = 0; i < FIRST.length; i++) {
  const t = TEAMS[i % TEAMS.length];
  const first = FIRST[i];
  let last = LAST[Math.floor(rnd() * LAST.length)];
  while (used.has(first + last)) last = LAST[Math.floor(rnd() * LAST.length)];
  used.add(first + last);
  const role = t.roles[Math.floor(rnd() * t.roles.length)];
  const day = new Date(Date.UTC(2023, 0, 1) + Math.floor(rnd() * 1400) * 86400000).toISOString().slice(0, 10);
  const r = ranking(t.bias);
  const id = next++;
  batch.set(db.collection('employees').doc(String(id)), {
    id, userId: null, name: `${first} ${last}`, email: `${first}.${last}@example.com`.toLowerCase(), role, team: t.team,
    testDate: day, ranking: rnd() < 0.15 ? r.slice(0, 5) : r, reportFile: null,
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
}

batch.set(counters, { employees: next - 1 }, { merge: true });
await batch.commit();
console.log(`Added ${FIRST.length} demo people.`);

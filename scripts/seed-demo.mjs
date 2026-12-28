// Fills the hub with ~40 fictional people so you can see it working.
// Usage (with the Firebase emulators running, see README):
//   npm run seed:demo     adds 40 demo people
//   npm run reset:demo    removes them again
// Everyone here is made up and uses @example.com addresses.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { demoPeople } from './demo-people.mjs';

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

const counters = db.collection('meta').doc('counters');
let next = ((await counters.get()).get('employees') ?? 0) + 1;
const batch = db.batch();
const people = demoPeople();
for (const p of people) {
  const id = next++;
  batch.set(db.collection('employees').doc(String(id)), {
    id, userId: null, ...p, reportFile: null,
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
}

batch.set(counters, { employees: next - 1 }, { merge: true });
await batch.commit();
console.log(`Added ${people.length} demo people.`);

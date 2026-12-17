import 'server-only';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { firestore } from './firebase-admin';

// Firestore layout:
//   users/{uid}         accounts (uid from Firebase Authentication)
//   employees/{id}      profiles; id is a small number so links stay short (/people/12)
//   meta/counters       the next profile number
// Security rules deny all browser access (firestore.rules): only this server reads and writes.

export interface UserDoc {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

export interface EmployeeDoc {
  id: number;
  userId: string | null;
  name: string;
  email: string;
  role: string;
  team: string;
  testDate: string | null; // YYYY-MM-DD
  ranking: string[];
  reportFile: string | null;
}

export interface Employee {
  id: number;
  userId: string | null;
  name: string;
  email: string;
  role: string;
  team: string;
  testDate: string | null;
  ranking: string[];
  hasReport: boolean;
}

export type EmployeeFields = Omit<EmployeeDoc, 'id'>;

const g = globalThis as unknown as { __hubDb?: Firestore };
function db(): Firestore {
  if (!g.__hubDb) {
    g.__hubDb = firestore();
    g.__hubDb.settings({ ignoreUndefinedProperties: true });
  }
  return g.__hubDb;
}
const employees = () => db().collection('employees');
const counters = () => db().collection('meta').doc('counters');

function asEmployee(data: FirebaseFirestore.DocumentData): EmployeeDoc {
  return {
    id: Number(data.id),
    userId: data.userId ?? null,
    name: data.name ?? '',
    email: data.email ?? '',
    role: data.role ?? '',
    team: data.team ?? '',
    testDate: data.testDate ?? null,
    ranking: Array.isArray(data.ranking) ? data.ranking : [],
    reportFile: data.reportFile ?? null,
  };
}

export function toEmployee(r: EmployeeDoc): Employee {
  const { reportFile, ...rest } = r;
  return { ...rest, hasReport: !!reportFile };
}

export async function listEmployees(): Promise<Employee[]> {
  const snap = await employees().get();
  return snap.docs
    .map((d) => toEmployee(asEmployee(d.data())))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

export async function getEmployee(id: number): Promise<EmployeeDoc | undefined> {
  if (!Number.isInteger(id) || id < 1) return undefined;
  const doc = await employees().doc(String(id)).get();
  return doc.exists ? asEmployee(doc.data()!) : undefined;
}

export async function getEmployeeForUser(uid: string): Promise<EmployeeDoc | undefined> {
  const snap = await employees().where('userId', '==', uid).limit(1).get();
  return snap.empty ? undefined : asEmployee(snap.docs[0].data());
}

/** Creates a profile. Returns null when the account already has one. */
export async function createEmployee(fields: EmployeeFields): Promise<number | null> {
  return db().runTransaction(async (tx) => {
    if (fields.userId) {
      const existing = await tx.get(employees().where('userId', '==', fields.userId).limit(1));
      if (!existing.empty) return null;
    }
    const c = await tx.get(counters());
    const id = ((c.data()?.employees as number | undefined) ?? 0) + 1;
    tx.set(counters(), { employees: id }, { merge: true });
    tx.set(employees().doc(String(id)), {
      ...fields,
      id,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return id;
  });
}

export async function updateEmployee(id: number, fields: Partial<EmployeeFields>): Promise<void> {
  await employees().doc(String(id)).update({ ...fields, updatedAt: FieldValue.serverTimestamp() });
}

export async function deleteEmployee(id: number): Promise<void> {
  await employees().doc(String(id)).delete();
}

export async function getUserById(uid: string): Promise<UserDoc | undefined> {
  const doc = await db().collection('users').doc(uid).get();
  if (!doc.exists) return undefined;
  const d = doc.data()!;
  return { id: doc.id, email: d.email, name: d.name, isAdmin: !!d.isAdmin };
}

/** Records the account on sign-in. The very first account becomes an admin. */
export async function upsertUser(uid: string, email: string, name: string, admin: boolean): Promise<UserDoc> {
  return db().runTransaction(async (tx) => {
    const ref = db().collection('users').doc(uid);
    const [doc, c] = await Promise.all([tx.get(ref), tx.get(counters())]);
    if (doc.exists) {
      const d = doc.data()!;
      const user = { id: uid, email, name: d.name || name, isAdmin: !!d.isAdmin || admin };
      tx.update(ref, { email, isAdmin: user.isAdmin, lastSignInAt: FieldValue.serverTimestamp() });
      return user;
    }
    const first = !c.data()?.users;
    const user = { id: uid, email, name, isAdmin: first || admin };
    tx.set(counters(), { users: ((c.data()?.users as number | undefined) ?? 0) + 1 }, { merge: true });
    tx.set(ref, { email, name, isAdmin: user.isAdmin, createdAt: FieldValue.serverTimestamp(), lastSignInAt: FieldValue.serverTimestamp() });
    return user;
  });
}

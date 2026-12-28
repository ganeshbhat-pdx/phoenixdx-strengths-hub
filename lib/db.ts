import 'server-only';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { firestore } from './firebase-admin';

// Firestore layout:
//   users/{uid}         accounts (uid from Firebase Authentication)
//   employees/{id}      profiles; id is a small number so links stay short (/people/12)
//   meta/counters       the next profile number
//   meta/access         emails given HR access from inside the hub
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
  photoFile: string | null;
  chapter: string;
  manager: string;
  /** Earlier results, newest first. */
  history: PastResult[];
}

export interface PastResult {
  testDate: string | null;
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
  photo: string | null;
  chapter: string;
  manager: string;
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
    photoFile: data.photoFile ?? null,
    chapter: data.chapter ?? '',
    manager: data.manager ?? '',
    history: Array.isArray(data.history) ? data.history : [],
  };
}

export function toEmployee(r: EmployeeDoc): Employee {
  // Earlier results stay out of the shared list: only their owner and HR see them.
  const { reportFile, photoFile, history: _history, ...rest } = r;
  // The file name changes with every new photo, so browsers never show an old one.
  return { ...rest, hasReport: !!reportFile, photo: photoFile ? `/api/employees/${r.id}/photo?v=${photoFile.slice(0, 8)}` : null };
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

/**
 * The signed-in person's own card. A card HR made with their email becomes theirs the first time they sign in;
 * that is safe because an account can only be used once its email address has been confirmed.
 */
export async function getEmployeeForUser(user: { id: string; email: string }): Promise<EmployeeDoc | undefined> {
  const snap = await employees().where('userId', '==', user.id).limit(1).get();
  if (!snap.empty) return asEmployee(snap.docs[0].data());
  const made = (await employees().where('email', '==', user.email).get()).docs.map((d) => asEmployee(d.data())).find((e) => !e.userId);
  if (!made) return undefined;
  return (await claim(made.id, user, (e) => e.email === user.email)) ? { ...made, userId: user.id } : undefined;
}

/** Ties a card nobody owns yet to an account. Returns false if someone has it, or the account already has a card. */
export async function claim(id: number, user: { id: string; email: string }, allowed: (e: EmployeeDoc) => boolean): Promise<boolean> {
  return db().runTransaction(async (tx) => {
    const ref = employees().doc(String(id));
    const [doc, own] = await Promise.all([tx.get(ref), tx.get(employees().where('userId', '==', user.id).limit(1))]);
    if (!doc.exists || !own.empty) return false;
    const e = asEmployee(doc.data()!);
    if (e.userId || !allowed(e)) return false;
    tx.update(ref, { userId: user.id, email: user.email, updatedAt: FieldValue.serverTimestamp() });
    return true;
  });
}

export async function emailTaken(email: string, exceptId?: number): Promise<boolean> {
  const snap = await employees().where('email', '==', email).limit(2).get();
  return snap.docs.some((d) => Number(d.get('id')) !== exceptId);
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

// ---------- Levels of access ----------
// There are two: HR access (add, edit and remove anyone's card, and give HR access) and everyone else (their own card only).

const access = () => db().collection('meta').doc('access');

export async function hrEmails(): Promise<string[]> {
  const list = (await access().get()).data()?.hr;
  return Array.isArray(list) ? list : [];
}

/** Accounts marked as HR when they first signed in (the first account, and anyone in ADMIN_EMAILS). */
export async function hrAccounts(): Promise<UserDoc[]> {
  const snap = await db().collection('users').where('isAdmin', '==', true).get();
  return snap.docs.map((d) => ({ id: d.id, email: d.get('email'), name: d.get('name'), isAdmin: true }));
}

export async function giveHrAccess(email: string): Promise<void> {
  await access().set({ hr: FieldValue.arrayUnion(email) }, { merge: true });
}

export async function removeHrAccess(email: string): Promise<void> {
  await access().set({ hr: FieldValue.arrayRemove(email) }, { merge: true });
  const snap = await db().collection('users').where('email', '==', email).get();
  await Promise.all(snap.docs.map((d) => d.ref.update({ isAdmin: false })));
}

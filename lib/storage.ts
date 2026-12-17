import 'server-only';
import crypto from 'node:crypto';
import { bucket } from './firebase-admin';

// Uploaded reports live in Firebase Storage under reports/. Storage rules (storage.rules)
// deny all browser access, so only this server can read them.

const NAME_RE = /^[\w-]+\.pdf$/;
const file = (name: string) => bucket().file(`reports/${name}`);

export async function putReport(bytes: Uint8Array): Promise<string> {
  const name = `${crypto.randomUUID()}.pdf`;
  await file(name).save(Buffer.from(bytes), { contentType: 'application/pdf', resumable: false });
  return name;
}

export async function getReport(name: string): Promise<Uint8Array | null> {
  if (!NAME_RE.test(name)) return null;
  try {
    const [buf] = await file(name).download();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export async function deleteReport(name: string | null): Promise<void> {
  if (!name || !NAME_RE.test(name)) return;
  await file(name).delete({ ignoreNotFound: true }).catch(() => {});
}

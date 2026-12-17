import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Uploaded reports live in a private Supabase Storage bucket in production.
// Without Supabase settings (local development) they go to DATA_DIR/reports on disk.

const BUCKET = process.env.SUPABASE_REPORTS_BUCKET ?? 'reports';
const NAME_RE = /^[\w-]+\.pdf$/;

function supabase() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  // New secret keys (sb_secret_…) go in the apikey header only; legacy service_role JWTs also need Bearer.
  const headers: Record<string, string> = key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
  return { url, headers };
}

function localDir() {
  const dir = path.join(path.resolve(process.env.DATA_DIR ?? 'data'), 'reports');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function ensureBucket(sb: NonNullable<ReturnType<typeof supabase>>) {
  const res = await fetch(`${sb.url}/storage/v1/bucket`, {
    method: 'POST',
    headers: { ...sb.headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false, file_size_limit: 15728640, allowed_mime_types: ['application/pdf'] }),
  });
  if (!res.ok && res.status !== 409) {
    const text = await res.text();
    if (!/already exists|Duplicate/i.test(text)) throw new Error(`Couldn’t create the reports bucket (${res.status}).`);
  }
}

/** Saves a PDF and returns its stored name. */
export async function putReport(bytes: Uint8Array): Promise<string> {
  const name = `${crypto.randomUUID()}.pdf`;
  const sb = supabase();
  if (!sb) {
    fs.writeFileSync(path.join(localDir(), name), bytes, { mode: 0o600 });
    return name;
  }
  const upload = () =>
    fetch(`${sb.url}/storage/v1/object/${BUCKET}/${name}`, {
      method: 'POST',
      headers: { ...sb.headers, 'Content-Type': 'application/pdf', 'x-upsert': 'false' },
      body: Buffer.from(bytes),
    });
  let res = await upload();
  if (!res.ok) {
    // First upload on a fresh project: create the private bucket, then try once more.
    await ensureBucket(sb);
    res = await upload();
  }
  if (!res.ok) throw new Error(`Couldn’t store the report (${res.status}).`);
  return name;
}

export async function getReport(name: string): Promise<Uint8Array | null> {
  if (!NAME_RE.test(name)) return null;
  const sb = supabase();
  if (!sb) {
    const file = path.join(localDir(), name);
    return fs.existsSync(file) ? new Uint8Array(fs.readFileSync(file)) : null;
  }
  const res = await fetch(`${sb.url}/storage/v1/object/${BUCKET}/${name}`, { headers: sb.headers });
  if (!res.ok) return null;
  return new Uint8Array(await res.arrayBuffer());
}

export async function deleteReport(name: string | null): Promise<void> {
  if (!name || !NAME_RE.test(name)) return;
  const sb = supabase();
  if (!sb) {
    fs.rmSync(path.join(localDir(), name), { force: true });
    return;
  }
  await fetch(`${sb.url}/storage/v1/object/${BUCKET}/${name}`, { method: 'DELETE', headers: sb.headers }).catch(() => {});
}

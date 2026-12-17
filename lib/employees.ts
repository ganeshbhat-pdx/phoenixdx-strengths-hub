import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { REPORTS_DIR } from './db';
import { parseReportPdf } from './parse';
import { normaliseRanking } from './strengths';

export interface EmployeeInput {
  name: string;
  email: string;
  role: string;
  team: string;
  testDate: string | null;
  ranking: string[] | null;
  report: Uint8Array | null;
}

const MAX_BYTES = 15 * 1024 * 1024;
const clean = (v: FormDataEntryValue | null, max = 120) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max);

/** Reads and validates the employee form. Returns an error message or the input. */
export async function readEmployeeForm(form: FormData, requireRanking: boolean): Promise<string | EmployeeInput> {
  const name = clean(form.get('name'), 80);
  const email = clean(form.get('email'), 120).toLowerCase();
  const role = clean(form.get('role'));
  const team = clean(form.get('team'));
  const testDateRaw = clean(form.get('testDate'), 10);
  if (name.length < 2) return 'Enter a name.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  if (!role) return 'Enter a role.';
  if (!team) return 'Enter a team.';
  const testDate = /^\d{4}-\d{2}-\d{2}$/.test(testDateRaw) ? testDateRaw : null;

  let report: Uint8Array | null = null;
  let ranking: string[] | null = null;
  const file = form.get('report');
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return 'That file is larger than 15 MB.';
    report = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...report.slice(0, 4)) !== '%PDF') return 'That file isn’t a PDF.';
    try {
      const parsed = await parseReportPdf(report);
      if (parsed.ranking.length >= 5) ranking = parsed.ranking;
    } catch {
      /* fall through to the manual ranking */
    }
  }
  if (!ranking) {
    const raw = form.get('ranking');
    if (raw) {
      try {
        ranking = normaliseRanking(JSON.parse(String(raw)));
      } catch {
        ranking = null;
      }
      if (!ranking) return 'Pick five different themes, in order.';
    }
  }
  if (requireRanking && !ranking) return 'Upload a CliftonStrengths PDF or pick your top five themes.';
  return { name, email, role, team, testDate, ranking, report };
}

export function saveReport(bytes: Uint8Array): string {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const file = `${crypto.randomUUID()}.pdf`;
  fs.writeFileSync(path.join(REPORTS_DIR, file), bytes, { mode: 0o600 });
  return file;
}

export function removeReport(file: string | null) {
  if (!file || !/^[\w-]+\.pdf$/.test(file)) return;
  fs.rmSync(path.join(REPORTS_DIR, file), { force: true });
}

export function reportPath(file: string): string | null {
  if (!/^[\w-]+\.pdf$/.test(file)) return null;
  return path.join(REPORTS_DIR, file);
}

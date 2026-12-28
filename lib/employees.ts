import 'server-only';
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
  /** A new photo, null to take the photo off, or undefined to leave it as it is. */
  photo?: Uint8Array | null;
  /** Kept by admins; ignored from anyone else. */
  chapter?: string;
  manager?: string;
}

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_PHOTO = 1024 * 1024; // the browser has already shrunk it
const clean = (v: FormDataEntryValue | null, max = 120) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max);

/**
 * Reads and validates the employee form. Returns an error message or the input.
 * Admins can leave gaps (role, team) for the person to fill in; people finishing their own card can't.
 */
export async function readEmployeeForm(form: FormData, requireRanking: boolean, allowGaps = false): Promise<string | EmployeeInput> {
  const name = clean(form.get('name'), 80);
  const email = clean(form.get('email'), 120).toLowerCase();
  const role = clean(form.get('role'));
  const team = clean(form.get('team'));
  const testDateRaw = clean(form.get('testDate'), 10);
  if (name.length < 2) return 'Enter a name.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  if (!role && !allowGaps) return 'Enter a role.';
  if (!team && !allowGaps) return 'Enter a team.';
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
  let photo: Uint8Array | null | undefined;
  const pic = form.get('photo');
  if (pic === 'none') photo = null;
  else if (pic instanceof File && pic.size > 0) {
    if (pic.size > MAX_PHOTO) return 'That photo is too large.';
    photo = new Uint8Array(await pic.arrayBuffer());
    if (photo[0] !== 0xff || photo[1] !== 0xd8) return 'That photo couldn’t be used. Try a different one.';
  }
  return { name, email, role, team, testDate, ranking, report, photo, chapter: form.has('chapter') ? clean(form.get('chapter')) : undefined, manager: form.has('manager') ? clean(form.get('manager')).toLowerCase() : undefined };
}

// Turns what the Drive connector returns for the register spreadsheet into people.
// Connectors hand a sheet back as CSV, tab-separated text or a Markdown table, so all three are read.
import type { Person } from '@/lib/stats';
import { findTheme } from '@/lib/strengths';

function splitRow(line: string): string[] {
  const t = line.trim();
  if (t.startsWith('|')) {
    return t
      .replace(/^\||\|$/g, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.replace(/\\(.)/g, '$1').trim());
  }
  if (t.includes('\t')) return line.split('\t').map((c) => c.trim());
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') (cur += '"'), i++;
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') out.push(cur.trim()), (cur = '');
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Accepts 2026-12-17, 17/12/2026 (Australian order) and 17 Dec 2026. */
export function readDate(s: string): string | null {
  const iso = (y: string, m: number, d: string) => (m >= 1 && m <= 12 && +d >= 1 && +d <= 31 ? `${y}-${String(m).padStart(2, '0')}-${d.padStart(2, '0')}` : null);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return iso(m[1], +m[2], m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return iso(m[3], +m[2], m[1]);
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})$/);
  if (m) return iso(m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1]);
  return null;
}

/** A number that stays the same for a person when rows are added or moved. */
export function stableId(key: string): number {
  let h = 2166136261;
  for (const c of key.trim().toLowerCase()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return (h >>> 0) || 1;
}

const COLS: [keyof Pick<Person, 'name' | 'role' | 'team' | 'email' | 'testDate'>, RegExp][] = [
  ['email', /e-?mail/i],
  ['testDate', /date|tested/i],
  ['team', /team|department|practice/i],
  ['role', /role|title|position/i],
  ['name', /name/i],
];

export interface Register {
  people: Person[];
  /** Rows that name someone but don't hold at least five valid themes. */
  skipped: string[];
}

export function parseRegister(text: string): Register {
  const rows = text.split(/\r?\n/).filter((l) => l.trim()).map(splitRow);
  const at = rows.findIndex((r) => r.some((c) => /^(full )?name$/i.test(c)) && r.some((c) => /team|role|theme|email/i.test(c)));
  if (at < 0) return { people: [], skipped: [] };
  const idx: Partial<Record<string, number>> = {};
  rows[at].forEach((h, i) => {
    const col = COLS.find(([k, re]) => idx[k] === undefined && re.test(h));
    if (col && !/theme/i.test(h)) idx[col[0]] = i;
  });
  const known = new Set(Object.values(idx));
  const people: Person[] = [];
  const skipped: string[] = [];
  const seen = new Set<number>();
  for (const r of rows.slice(at + 1)) {
    const get = (k: string) => (idx[k] === undefined ? '' : (r[idx[k]!] ?? ''));
    const name = get('name');
    if (!name || /^[-: ]+$/.test(name)) continue;
    const ranking: string[] = [];
    r.forEach((cell, i) => {
      if (known.has(i)) return;
      for (const bit of cell.split(/[,;]/)) {
        const t = findTheme(bit.replace(/^\s*\d+[.)]\s*/, ''));
        if (t && !ranking.includes(t.name)) ranking.push(t.name);
      }
    });
    const id = stableId(get('email') || name);
    if (ranking.length < 5 || seen.has(id)) {
      skipped.push(name);
      continue;
    }
    seen.add(id);
    people.push({ id, name, role: get('role'), team: get('team'), email: get('email'), testDate: readDate(get('testDate')), ranking });
  }
  return { people, skipped };
}

import { THEME_NAMES, findTheme } from './strengths';

export interface ParsedReport {
  /** Name printed in the report header, in title case. */
  name: string | null;
  /** Assessment date from the report header, as YYYY-MM-DD. */
  testDate: string | null;
  /** Themes in rank order (5 for a Top 5 report, 34 for a full report). */
  ranking: string[];
  kind: 'top5' | 'top10' | 'full34' | 'partial';
}

const THEME_PATTERN = [...THEME_NAMES]
  .sort((a, b) => b.length - a.length)
  .map((n) => n.replace(/-/g, '\\s*-\\s*'))
  .join('|');

// "12. Self-Assurance" style entries. The look-ahead stops "Strategic" matching inside "Strategically".
const RANKED_RE = new RegExp(`(?:^|[^\\d])(\\d{1,2})\\s*\\.\\s*(${THEME_PATTERN})(?![A-Za-z])`, 'g');

// Report header: "FIRSTNAME LASTNAME | 12-17-2026" (Gallup prints the date as MM-DD-YYYY).
const HEADER_RE = /([A-Z][A-Z'’.\- ]{1,80}?)\s*\|\s*(\d{1,2})[-/](\d{1,2})[-/](\d{4})/;

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(^|[\s'’\-])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());
}

export function parseReportText(text: string): ParsedReport {
  const byRank = new Map<number, string>();
  for (const m of text.matchAll(RANKED_RE)) {
    const rank = Number(m[1]);
    const t = findTheme(m[2].replace(/\s+/g, ''));
    if (!t || rank < 1 || rank > 34) continue;
    // The first listing (the summary on page one) wins over later mentions.
    if (!byRank.has(rank)) byRank.set(rank, t.name);
  }

  const ranking: string[] = [];
  for (let r = 1; r <= 34; r++) {
    const name = byRank.get(r);
    if (!name || ranking.includes(name)) break;
    ranking.push(name);
  }

  let name: string | null = null;
  let testDate: string | null = null;
  const h = text.match(HEADER_RE);
  if (h) {
    name = titleCase(h[1]);
    const [mm, dd, yyyy] = [Number(h[2]), Number(h[3]), Number(h[4])];
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      testDate = `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
  }

  const kind =
    ranking.length === 34 ? 'full34' : ranking.length === 10 ? 'top10' : ranking.length === 5 ? 'top5' : 'partial';
  return { name, testDate, ranking, kind };
}

/** Extracts the ranked themes from a CliftonStrengths PDF report. */
export async function parseReportPdf(bytes: Uint8Array): Promise<ParsedReport> {
  const { extractText, getDocumentProxy } = await import('unpdf');
  // pdf.js takes ownership of (detaches) the buffer it's given, so hand it a copy and keep the caller's bytes intact.
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const pages = Math.min(pdf.numPages, 4);
  const { text } = await extractText(pdf, { mergePages: false });
  const first = (text as string[]).slice(0, pages).join('\n');
  const parsed = parseReportText(first);
  if (parsed.ranking.length < 5) {
    // Some layouts put the ranked list further in: fall back to the whole document.
    const all = parseReportText((text as string[]).join('\n'));
    if (all.ranking.length > parsed.ranking.length) return { ...all, name: parsed.name ?? all.name, testDate: parsed.testDate ?? all.testDate };
  }
  return parsed;
}

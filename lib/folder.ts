// Sorts a folder of mixed files into CliftonStrengths reports and everything else.
// Runs in the browser, so files that aren't reports never leave the person's computer.
import { parseReportPdf, type ParsedReport } from './parse';
import { sameName } from './cards';

export interface FolderFile {
  file: File;
  path: string;
}
export interface FoundReport extends FolderFile {
  parsed: ParsedReport;
}
export interface LeftOut extends FolderFile {
  reason: string;
  /** Set when it is a readable report that was left out for another reason. */
  parsed?: ParsedReport;
}
export interface StaffRow {
  name: string;
  email: string;
  role: string;
  team: string;
  chapter: string;
  /** Name or email, whichever the file has. */
  manager: string;
}

const MAX_BYTES = 15 * 1024 * 1024;
const JUNK = /^(\.|~\$|thumbs\.db$|desktop\.ini$)/i;

/** Everything dropped, including files inside folders inside folders. Call it straight from the drop event. */
export async function droppedFiles(dt: DataTransfer): Promise<FolderFile[]> {
  const entries = [...dt.items].map((i) => i.webkitGetAsEntry?.()).filter((e): e is FileSystemEntry => !!e);
  if (!entries.length) return pickedFiles(dt.files);
  const out: FolderFile[] = [];
  async function walk(e: FileSystemEntry) {
    if (e.isFile) {
      const file = await new Promise<File>((ok, no) => (e as FileSystemFileEntry).file(ok, no)).catch(() => null);
      if (file) out.push({ file, path: e.fullPath.replace(/^\//, '') });
    } else {
      const reader = (e as FileSystemDirectoryEntry).createReader();
      // Browsers hand back a folder's contents a hundred at a time.
      for (;;) {
        const some = await new Promise<FileSystemEntry[]>((ok) => reader.readEntries(ok, () => ok([])));
        if (!some.length) break;
        for (const x of some) await walk(x);
      }
    }
  }
  for (const e of entries) await walk(e);
  return out.filter((f) => !JUNK.test(f.file.name));
}

export function pickedFiles(list: FileList | null): FolderFile[] {
  return [...(list ?? [])].map((file) => ({ file, path: file.webkitRelativePath || file.name })).filter((f) => !JUNK.test(f.file.name));
}

/** Reads one file: a report, or the reason it isn't one. */
export async function checkFile(f: FolderFile): Promise<FoundReport | LeftOut> {
  if (!/\.pdf$/i.test(f.file.name)) return { ...f, reason: 'Not a PDF' };
  if (f.file.size > MAX_BYTES) return { ...f, reason: 'Larger than 15 MB' };
  try {
    const bytes = new Uint8Array(await f.file.arrayBuffer());
    if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') return { ...f, reason: 'Not a real PDF' };
    const parsed = await parseReportPdf(bytes);
    return parsed.ranking.length >= 5 ? { ...f, parsed } : { ...f, reason: 'No CliftonStrengths results inside' };
  } catch {
    return { ...f, reason: 'Couldn’t be opened' };
  }
}

/** When a folder holds several reports for one person, keeps the newest and sets the others aside. */
export function newestOnly(found: FoundReport[]): { keep: FoundReport[]; older: LeftOut[] } {
  const keep: FoundReport[] = [];
  const older: LeftOut[] = [];
  for (const f of [...found].sort((a, b) => (b.parsed.testDate ?? '').localeCompare(a.parsed.testDate ?? ''))) {
    const name = f.parsed.name;
    if (name && keep.some((k) => k.parsed.name && sameName(k.parsed.name, name))) older.push({ ...f, reason: `Another report for ${name} is newer` });
    else keep.push(f);
  }
  const at = (f: FolderFile) => found.findIndex((x) => x.file === f.file);
  return { keep: keep.sort((a, b) => at(a) - at(b)), older };
}

/** Splits CSV text into rows, allowing quoted values with commas inside. */
function csvRows(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  const sep = (text.split('\n')[0].match(/;/g)?.length ?? 0) > (text.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const end = () => {
    rows[rows.length - 1].push(cell.trim());
    cell = '';
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') cell += text[++i];
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) end();
    else if (c === '\n') {
      end();
      rows.push([]);
    } else if (c !== '\r') cell += c;
  }
  end();
  return rows;
}

/** Reads a staff list saved as CSV. Returns nothing unless it has a name column and at least one other detail. */
export function readStaffList(text: string): StaffRow[] {
  const [head, ...rows] = csvRows(text.replace(/^\uFEFF/, ''));
  const col = (re: RegExp) => head.findIndex((h) => re.test(h.trim()));
  const at = { name: col(/^(full |employee |staff )?name$/i), first: col(/^(first|given) ?name$/i), last: col(/^(last|family) ?name$|^surname$/i), email: col(/^(work |company |employee )?e-?mail/i), role: col(/^role|^job|position|^title$/i), team: col(/team|department|division/i), chapter: col(/chapter|guild|practice/i), manager: col(/manager|reports ?to|supervisor/i) };
  if ((at.name < 0 && (at.first < 0 || at.last < 0)) || (at.email < 0 && at.role < 0 && at.team < 0 && at.chapter < 0 && at.manager < 0)) return [];
  const get = (r: string[], i: number) => (i < 0 ? '' : (r[i] ?? ''));
  return rows
    .map((r) => ({ name: at.name >= 0 ? get(r, at.name) : `${get(r, at.first)} ${get(r, at.last)}`.trim(), email: get(r, at.email).toLowerCase(), role: get(r, at.role), team: get(r, at.team), chapter: get(r, at.chapter), manager: get(r, at.manager) }))
    .filter((r) => r.name);
}

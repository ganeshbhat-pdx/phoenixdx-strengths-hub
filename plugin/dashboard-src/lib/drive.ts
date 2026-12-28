// Live data: reads the Strengths folder through the viewer's own Drive connector.
// Nothing is stored in the page. Someone without access to the folder gets no data.
import type { Person } from '@/lib/stats';
import { parseReportText } from '@/lib/parse';
import type { HubConfig } from './config';
import { parseRegister, stableId } from './register';

export interface DriveFile {
  id: string;
  title: string;
  mimeType: string;
  modifiedTime: string | null;
  viewUrl?: string;
}
export interface McpError {
  code: string;
  message?: string;
  retryable?: boolean;
}
interface McpResult {
  payload?: unknown;
  content?: { type: string; text?: string }[];
  cache?: { storedAt: number };
}
export interface Mcp {
  callTool(server: string, tool: string, input: unknown, opts?: unknown): Promise<McpResult>;
  watchTool(server: string, tool: string, input: unknown, handler: (ev: { type: 'data'; result: McpResult } | { type: 'error'; error: McpError }) => void, opts?: unknown): () => void;
  invalidate(server?: string): Promise<void>;
}

export interface Snapshot {
  people: Person[];
  files: DriveFile[];
  /** Report files that couldn't be read as a CliftonStrengths report. */
  unread: string[];
  skipped: string[];
  registerFound: boolean;
  checkedAt: number;
}

const DAY = 86400000;

export function folderQuery(folderId: string): string {
  return `'${folderId.replace(/[^\w-]/g, '')}' in ancestors`;
}

export function filesFrom(r: McpResult): { files: DriveFile[]; next: string | null } {
  const p = (r.payload ?? {}) as { files?: Record<string, unknown>[]; nextPageToken?: string };
  const files = (Array.isArray(p.files) ? p.files : [])
    .filter((f) => typeof f.id === 'string')
    .map((f) => ({
      id: String(f.id),
      title: String(f.title ?? f.name ?? 'Untitled'),
      mimeType: String(f.mimeType ?? ''),
      modifiedTime: typeof f.modifiedTime === 'string' ? f.modifiedTime : null,
      viewUrl: typeof f.viewUrl === 'string' && f.viewUrl.startsWith('https://') ? f.viewUrl : undefined,
    }))
    .filter((f) => f.mimeType !== 'application/vnd.google-apps.folder');
  return { files, next: p.nextPageToken || null };
}

export function textFrom(r: McpResult): string {
  if (typeof r.payload === 'string') return r.payload;
  const p = r.payload as { fileContent?: unknown; content?: unknown; text?: unknown } | undefined;
  for (const v of [p?.fileContent, p?.content, p?.text]) if (typeof v === 'string') return v;
  return (r.content ?? []).map((c) => c.text ?? '').join('\n');
}

const bare = (t: string) => t.replace(/\.(xlsx|csv|gsheet|pdf)$/i, '').trim().toLowerCase();
const isPdf = (f: DriveFile) => f.mimeType === 'application/pdf' || /\.pdf$/i.test(f.title);

/** The report in the folder that carries this person's first and last name in its file name. */
export function reportFor(name: string, files: DriveFile[]): DriveFile | undefined {
  const parts = name.toLowerCase().split(/\s+/);
  return files.find((f) => {
    const words = bare(f.title).split(/[^\p{L}'’]+/u);
    return isPdf(f) && words.includes(parts[0]) && words.includes(parts[parts.length - 1]);
  });
}

/** Keeps watching the folder and calls back with everything the dashboard needs. Returns a stop function. */
export function watchFolder(mcp: Mcp, cfg: HubConfig, onData: (s: Snapshot) => void, onError: (e: McpError) => void): () => void {
  const { connector, tools } = cfg;
  const poll = { cache: { staleTime: 30000, gcTime: DAY }, refetchInterval: Math.max(1, cfg.refreshMinutes) * 60000 };
  let files: DriveFile[] = [];
  let register: ReturnType<typeof parseRegister> | null = null;
  let registerId: string | null = null;
  let stopRegister = () => {};
  let stopped = false;
  let turn = 0;
  let checkedAt = 0;

  async function publish() {
    const mine = ++turn;
    const base = register?.people ?? [];
    const people = base.map((p) => {
      const f = reportFor(p.name, files);
      return f?.viewUrl ? { ...p, hasReport: true, reportUrl: f.viewUrl } : p;
    });
    // Reports nobody has added to the register yet are read straight from the PDF.
    const covered = new Set(base.map((p) => reportFor(p.name, files)?.id));
    const extra = files.filter((f) => isPdf(f) && !covered.has(f.id)).slice(0, 80);
    const unread: string[] = [];
    const queue = [...extra];
    const found: Person[] = [];
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let f = queue.shift(); f && mine === turn && !stopped; f = queue.shift()) {
          try {
            const input = { fileId: f.id };
            let r = await mcp.callTool(connector, tools.read, input, { cache: { staleTime: 7 * DAY, gcTime: 7 * DAY } });
            if (r.cache && f.modifiedTime && Date.parse(f.modifiedTime) > r.cache.storedAt) r = await mcp.callTool(connector, tools.read, input, { cache: { staleTime: 7 * DAY, gcTime: 7 * DAY, refresh: true } });
            const rep = parseReportText(textFrom(r));
            if (!rep.name || rep.ranking.length < 5) unread.push(f.title);
            else found.push({ id: stableId(rep.name), name: rep.name, role: 'Role not set', team: 'Team not set', email: '', testDate: rep.testDate, ranking: rep.ranking, hasReport: !!f.viewUrl, reportUrl: f.viewUrl });
          } catch {
            unread.push(f.title);
          }
        }
      }),
    );
    if (mine !== turn || stopped) return;
    const names = new Set(people.map((p) => p.name.toLowerCase()));
    for (const p of found.sort((a, b) => a.name.localeCompare(b.name)))
      if (!names.has(p.name.toLowerCase())) names.add(p.name.toLowerCase()), people.push(p);
    onData({ people, files, unread, skipped: register?.skipped ?? [], registerFound: !!registerId, checkedAt });
  }

  const input = { query: folderQuery(cfg.folderId), pageSize: 100, excludeContentSnippets: true };
  const stopList = mcp.watchTool(
    connector,
    tools.search,
    input,
    async (ev) => {
      if (ev.type === 'error') return onError(ev.error);
      try {
        let { files: all, next } = filesFrom(ev.result);
        checkedAt = ev.result.cache?.storedAt ?? Date.now();
        for (let i = 0; next && i < 9; i++) {
          const more = filesFrom(await mcp.callTool(connector, tools.search, { ...input, pageToken: next }));
          all = all.concat(more.files);
          next = more.next;
        }
        if (stopped) return;
        files = [...new Map(all.map((f) => [f.id, f])).values()];
      } catch (e) {
        return onError(e as McpError);
      }
      const reg = files.find((f) => !isPdf(f) && bare(f.title) === bare(cfg.register));
      if (reg?.id !== registerId || !reg) {
        stopRegister();
        registerId = reg?.id ?? null;
        register = null;
        if (reg)
          stopRegister = mcp.watchTool(
            connector,
            tools.read,
            { fileId: reg.id },
            (e) => {
              if (e.type === 'error') return onError(e.error);
              register = parseRegister(textFrom(e.result));
              checkedAt = Math.max(checkedAt, e.result.cache?.storedAt ?? Date.now());
              void publish();
            },
            poll,
          );
        else void publish();
      } else if (register) void publish();
    },
    poll,
  );
  return () => {
    stopped = true;
    stopList();
    stopRegister();
  };
}

/** What to tell the viewer for each way the connection can fail, so they know the one thing that fixes it. */
export function explain(code: string, connector: string): { title: string; body: string; lost: boolean } {
  switch (code) {
    case 'needs_reauth':
      return { title: `Sign in to ${connector} again`, body: `Your sign-in has expired. In Claude, open Customize, then Connectors, choose ${connector} and reconnect it. Then reload this page.`, lost: true };
    case 'server_not_connected':
    case 'server_not_found':
      return { title: `Connect ${connector}`, body: `This page reads the Strengths folder through your own Google account. In Claude, open Customize, then Connectors, and connect ${connector}. Then reload this page.`, lost: true };
    case 'selection_required':
      return { title: `Choose which ${connector} to use`, body: 'You have more than one connector with this name. Pick one when Claude asks, or reload this page to be asked again.', lost: true };
    case 'not_in_manifest':
    case 'approval_required':
    case 'consent_required':
    case 'not_granted':
      return { title: 'This page needs your permission', body: `Reload the page and choose Allow so it can read the Strengths folder through your ${connector} connector.`, lost: true };
    case 'blocked_by_policy':
      return { title: `${connector} isn't available to this page`, body: 'It may be switched off for artifacts in your organisation. An owner can check Organisation settings, then Capabilities.', lost: true };
    case 'no_mcp':
      return { title: 'Open this page in Claude', body: 'Live results only load when you are signed in to Claude with your PhoenixDX account.', lost: true };
    case 'tool_error':
      return { title: "The folder couldn't be read", body: 'Check that the Strengths folder in Drive is shared with you, then try again.', lost: false };
    default:
      return { title: "Drive didn't answer", body: 'This is usually brief. Try again in a moment.', lost: false };
  }
}

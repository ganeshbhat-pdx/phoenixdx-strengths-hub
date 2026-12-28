import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Person } from '@/lib/stats';
import { parseReportText } from '@/lib/parse';
import { readConfig, type HubConfig } from './config';
import { ARRIVALS, demoPeople } from './seed';
import { stableId } from './register';
import { explain, watchFolder, type DriveFile, type Mcp, type McpError, type Snapshot } from './drive';

declare global {
  interface Window {
    claude?: { use(name: string): Promise<unknown> };
  }
}
export async function use<T>(name: string): Promise<T | null> {
  try {
    return ((await window.claude?.use(name)) as T) ?? null;
  } catch {
    return null;
  }
}

interface Hub {
  cfg: HubConfig;
  people: Person[];
  files: DriveFile[];
  status: 'loading' | 'ready' | 'error';
  problem: { title: string; body: string } | null;
  checkedAt: number | null;
  unread: string[];
  skipped: string[];
  registerFound: boolean;
  busy: boolean;
  refresh(): void;
  /** Demo only: puts the next made-up report in the simulated folder. */
  dropReport(): void;
  dropsLeft: number;
  resetDemo(): void;
  arrival: Person | null;
  clearArrival(): void;
}
const Ctx = createContext<Hub>(null as unknown as Hub);
export const useHub = () => useContext(Ctx);

const DEMO_FILES: DriveFile[] = [
  { id: 'reg', title: 'Strengths Register', mimeType: 'application/vnd.google-apps.spreadsheet', modifiedTime: null },
];

export function HubProvider({ children }: { children: ReactNode }) {
  const cfg = useMemo(readConfig, []);
  const demo = cfg.mode === 'demo';
  const base = useMemo(() => (demo ? demoPeople() : []), [demo]);
  const [added, setAdded] = useState<Person[]>([]);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [problem, setProblem] = useState<Hub['problem']>(null);
  const [status, setStatus] = useState<Hub['status']>(demo ? 'ready' : 'loading');
  const [checkedAt, setCheckedAt] = useState<number | null>(demo ? Date.now() : null);
  const [busy, setBusy] = useState(false);
  const [arrival, setArrival] = useState<Person | null>(null);
  const [round, setRound] = useState(0);
  const mcpRef = useRef<Mcp | null>(null);
  const seen = useRef<Set<number> | null>(null);

  useEffect(() => {
    if (demo) return;
    let stop = () => {};
    let gone = false;
    (async () => {
      const mcp = await use<Mcp>('mcp');
      if (gone) return;
      const fail = (e: McpError) => {
        const x = explain(e.code, cfg.connector);
        setBusy(false);
        setProblem(x);
        // Access was refused or withdrawn: take the results off the screen.
        if (x.lost) setSnap(null);
        setStatus((s) => (x.lost || s !== 'ready' ? 'error' : s));
      };
      if (!mcp) return fail({ code: 'no_mcp' });
      mcpRef.current = mcp;
      stop = watchFolder(
        mcp,
        cfg,
        (s) => {
          if (seen.current) {
            const fresh = s.people.find((p) => !seen.current!.has(p.id));
            if (fresh) setArrival(fresh);
          }
          seen.current = new Set(s.people.map((p) => p.id));
          setSnap(s);
          setCheckedAt(s.checkedAt);
          setProblem(null);
          setBusy(false);
          setStatus('ready');
        },
        fail,
      );
    })();
    return () => {
      gone = true;
      stop();
    };
  }, [cfg, demo, round]);

  const refresh = useCallback(() => {
    setBusy(true);
    if (demo) {
      setTimeout(() => (setBusy(false), setCheckedAt(Date.now())), 900);
      return;
    }
    const mcp = mcpRef.current;
    if (!mcp || problem) {
      setProblem(null);
      setStatus((s) => (s === 'ready' ? s : 'loading'));
      setRound((r) => r + 1);
      return;
    }
    mcp.invalidate(cfg.connector).catch(() => setRound((r) => r + 1));
    setTimeout(() => setBusy(false), 15000);
  }, [cfg, demo, problem]);

  const dropReport = useCallback(() => {
    const a = ARRIVALS[added.length];
    if (!demo || busy || !a) return;
    setBusy(true);
    // Same reader as a real report: only the folder is simulated.
    setTimeout(() => {
      const r = parseReportText(a.text);
      const name = r.name!;
      const p: Person = { id: stableId(name), name, role: a.role, team: a.team, email: `${name.replace(' ', '.').toLowerCase()}@example.com`, testDate: r.testDate, ranking: r.ranking };
      setAdded((x) => [...x, p]);
      setArrival(p);
      setCheckedAt(Date.now());
      setBusy(false);
    }, 1600);
  }, [added.length, busy, demo]);

  const people = useMemo(() => (demo ? [...base, ...added] : (snap?.people ?? [])), [demo, base, added, snap]);
  const files = useMemo<DriveFile[]>(
    () =>
      demo
        ? [
            ...ARRIVALS.slice(0, added.length).map((a) => ({ id: a.file, title: a.file, mimeType: 'application/pdf', modifiedTime: 'now' })).reverse(),
            ...DEMO_FILES,
            ...base.map((p) => ({ id: String(p.id), title: `${p.name} - CliftonStrengths.pdf`, mimeType: 'application/pdf', modifiedTime: p.testDate })),
          ]
        : (snap?.files ?? []),
    [demo, base, added, snap],
  );

  const value: Hub = {
    cfg, people, files, status, problem, checkedAt, busy, refresh, dropReport, arrival,
    unread: snap?.unread ?? [],
    skipped: snap?.skipped ?? [],
    registerFound: demo || !!snap?.registerFound,
    dropsLeft: demo ? ARRIVALS.length - added.length : 0,
    resetDemo: () => (setAdded([]), setArrival(null)),
    clearArrival: () => setArrival(null),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAgo(t: number | null): string {
  const [, tick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(i);
  }, []);
  if (!t) return 'not yet';
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : new Date(t).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
}

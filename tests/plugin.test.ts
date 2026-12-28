import { describe, expect, it, vi } from 'vitest';
import { demoPeople, ARRIVALS } from '@/plugin/dashboard-src/lib/seed';
import { parseRegister, readDate } from '@/plugin/dashboard-src/lib/register';
import { applyFilter, cleanCard } from '@/plugin/dashboard-src/lib/cards';
import { facts, readAnswer, buildMessages } from '@/plugin/dashboard-src/lib/ask';
import { watchFolder, reportFor, type Mcp, type Snapshot } from '@/plugin/dashboard-src/lib/drive';
import { DEFAULTS } from '@/plugin/dashboard-src/lib/config';
import { parseReportText } from '@/lib/parse';

const T5 = ['Learner', 'Input', 'Self-Assurance', 'Woo', 'Focus'];

describe('register', () => {
  const want = { name: 'Sam O’Neil, Jr', role: 'Tech Lead', team: 'Data & AI', email: 'sam@example.com', testDate: '2026-12-17', ranking: T5 };
  it('reads CSV with quoted commas', () => {
    const r = parseRegister(`Name,Role,Team,Email,Test date,Theme 1,Theme 2,Theme 3,Theme 4,Theme 5\n"Sam O’Neil, Jr",Tech Lead,Data & AI,sam@example.com,17/12/2026,${T5}`);
    expect(r.people[0]).toMatchObject(want);
  });
  it('reads a Markdown table, with a title above it', () => {
    const r = parseRegister(`# Strengths Register\n\n| Name | Role | Team | Email | Test date | ${T5.map((_, i) => `Theme ${i + 1}`).join(' | ')} |\n|---|---|---|---|---|---|---|---|---|---|\n| Sam O’Neil, Jr | Tech Lead | Data & AI | sam@example.com | 17 Dec 2026 | ${T5.join(' | ')} |`);
    expect(r.people).toHaveLength(1);
    expect(r.people[0]).toMatchObject(want);
  });
  it('reads tabs, one "Themes" column and reports short rows', () => {
    const r = parseRegister(`Name\tTeam\tThemes\nAva\tDesign\t${T5.join(', ')}\nBen\tDesign\tWoo, Focus`);
    expect(r.people.map((p) => p.ranking)).toEqual([T5]);
    expect(r.skipped).toEqual(['Ben']);
  });
  it('keeps ids when rows move, and rejects impossible dates', () => {
    const row = (n: string) => `${n},Design,${T5}`;
    const h = 'Name,Team,T1,T2,T3,T4,T5\n';
    const a = parseRegister(h + [row('A B'), row('C D')].join('\n')).people;
    const b = parseRegister(h + [row('C D'), row('A B')].join('\n')).people;
    expect(a[0].id).toBe(b[1].id);
    expect(readDate('31/13/2026')).toBeNull();
  });
});

describe('demo', () => {
  it('has the website’s 40 people and readable arrivals', () => {
    const p = demoPeople();
    expect(p).toHaveLength(40);
    expect(p.every((x) => x.email.endsWith('@example.com'))).toBe(true);
    for (const a of ARRIVALS) expect(parseReportText(a.text)).toMatchObject({ kind: 'full34', ranking: expect.arrayContaining(a.top) });
  });
});

describe('cards and answers', () => {
  it('drops what it can’t show', () => {
    expect(cleanCard({ title: 'x', kind: 'script' })).toBeNull();
    expect(cleanCard({ title: 'x', kind: 'people', filter: { themes: ['woo', 'Nope'], leadDomain: 'zzz' }, limit: 1e9 })).toEqual({ title: 'x', kind: 'people', filter: { themes: ['Woo'] }, depth: 5, by: 'team', limit: 40 });
    expect(readAnswer({ answer: '' }, 'q')).toBeNull();
    expect(readAnswer({ answer: 'Hi', cards: [{ kind: 'pairs' }, { title: 'P', kind: 'pairs' }] }, 'q')!.cards).toHaveLength(1);
  });
  it('never sends email addresses to Claude', () => {
    const p = demoPeople();
    expect(facts(p)).not.toContain('@');
    expect(JSON.stringify(buildMessages('q', p, []))).not.toContain('@example.com');
    expect(applyFilter(p, { teams: ['design'] })).toHaveLength(6);
  });
});

describe('live folder', () => {
  const cfg = { ...DEFAULTS, mode: 'live' as const, folderId: 'F1' };
  const REG = `Name,Role,Team,Email,Test date,1,2,3,4,5\nAva Kim,Dev,Design,a@example.com,2026-01-02,${T5}`;
  const file = (id: string, title: string, mimeType = 'application/pdf') => ({ id, title, mimeType, modifiedTime: '2026-01-01T00:00:00Z', viewUrl: `https://drive.google.com/${id}` });
  it('joins the register with reports nobody has registered, and picks up changes', async () => {
    let files = [file('r', 'Strengths Register', 'application/vnd.google-apps.spreadsheet'), file('p1', 'Kim_Ava.pdf'), file('bad', 'Invoice.pdf')];
    const text: Record<string, string> = { r: REG, bad: 'Total due', p2: ARRIVALS[0].text };
    const handlers: (() => void)[] = [];
    const read = vi.fn(async (_s: string, _t: string, i: unknown) => ({ payload: { fileContent: text[(i as { fileId: string }).fileId] } }));
    const mcp: Mcp = {
      callTool: read,
      watchTool: (_s, tool, input, h) => {
        const run = () => h({ type: 'data', result: { payload: tool === 'search_files' ? { files } : { fileContent: text[(input as { fileId: string }).fileId] } } });
        handlers.push(run);
        queueMicrotask(run);
        return () => {};
      },
      invalidate: async () => {},
    };
    const got: Snapshot[] = [];
    watchFolder(mcp, cfg, (s) => got.push(s), (e) => { throw e; });
    await vi.waitFor(() => expect(got).toHaveLength(1));
    expect(got[0].people).toMatchObject([{ name: 'Ava Kim', hasReport: true, reportUrl: 'https://drive.google.com/p1' }]);
    expect(got[0].unread).toEqual(['Invoice.pdf']);
    expect(read).toHaveBeenCalledTimes(1);
    files = [...files, file('p2', 'new.pdf')];
    handlers[0]();
    await vi.waitFor(() => expect(got).toHaveLength(2));
    expect(got[1].people.map((p) => p.name)).toEqual(['Ava Kim', 'Jordan Ellis']);
  });
  it('matches file names on whole words', () => {
    expect(reportFor('Ann Lee', [file('x', 'Joanne Leeson.pdf')])).toBeUndefined();
  });
});

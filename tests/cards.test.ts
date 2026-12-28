import { describe, expect, it } from 'vitest';
import { applyResult, couldBe, missing, retakeDue, suggestEmail } from '@/lib/cards';
import { newestOnly, readStaffList, type FoundReport } from '@/lib/folder';
import { ask, everyoneUnder, orgChanges, topOfChart } from '@/lib/org';
import type { Person } from '@/lib/stats';
import { demoPeople } from '../scripts/demo-people.mjs';

const people: Person[] = demoPeople().map((p, i) => ({ id: i + 1, ...p }));
const by = (role: string) => people.filter((p) => p.role === role);
const [boss] = by('Tech Lead');
for (const [i, d] of by('Developer').entries()) Object.assign(d, { chapter: i % 2 ? 'Dev: Mobile' : 'Dev: Front end', manager: boss.email });
Object.assign(boss, { chapter: 'Dev: Back end' });
for (const d of people.filter((p) => p.team === 'Design')) d.chapter = 'Design';

describe('whose card is it', () => {
  it('links a card only when the confirmed address fits the name', () => {
    expect(couldBe('Alex Morgan', 'alex.morgan@example.com')).toBe(true);
    expect(couldBe('Alex Morgan', 'amorgan@example.com')).toBe(true);
    expect(couldBe('Alex Morgan', 'alex.moore@example.com')).toBe(false);
    expect(couldBe('Alex Morgan', 'sam.kim@example.com')).toBe(false);
    expect(couldBe('Alex', 'alex@example.com')).toBe(false);
  });
  it('suggests an address the way the company writes them', () => {
    expect(suggestEmail('Bea O’Fairley', people)).toBe('bea.ofairley@example.com');
    expect(suggestEmail('Bea Fairley', [])).toBe('');
  });
  it('lists what is missing', () => expect(missing({ email: 'a@b.c', role: '', team: 'X', testDate: null })).toEqual(['role', 'testDate']));
});

describe('results over time', () => {
  const r = (testDate: string | null, ...ranking: string[]) => ({ testDate, ranking });
  it('is due once more than four years old', () => {
    const today = new Date(2026, 11, 28);
    expect(retakeDue('2022-12-27', today)).toBe(true);
    expect(retakeDue('2022-12-28', today)).toBe(false);
    expect(retakeDue(null, today)).toBe(false);
  });
  it('keeps the old result when a newer one arrives', () => expect(applyResult(r('2022-01-01', 'A'), [], r('2026-01-01', 'B'))).toEqual({ now: r('2026-01-01', 'B'), log: [r('2022-01-01', 'A')] }));
  it('files an older result without changing the current one', () => expect(applyResult(r('2026-01-01', 'B'), [], r('2022-01-01', 'A'))).toEqual({ now: r('2026-01-01', 'B'), log: [r('2022-01-01', 'A')] }));
  it('treats the same date as a correction', () => expect(applyResult(r('2026-01-01', 'B'), [], r('2026-01-01', 'A')).log).toEqual([]));
});

describe('folders and staff lists', () => {
  it('keeps the newest report for each person', () => {
    const f = (name: string | null, testDate: string | null) => ({ file: new File([], `${name}${testDate}`), path: '', parsed: { name, testDate, ranking: [], kind: 'full34' } }) as FoundReport;
    const { keep, older } = newestOnly([f('Bea Fairley', '2021-01-01'), f('BEA FAIRLEY', '2025-01-01'), f(null, null), f(null, null)]);
    expect(keep.map((k) => k.parsed.testDate)).toEqual(['2025-01-01', null, null]);
    expect(older).toHaveLength(1);
  });
  it('reads quoted cells and ignores files that are not staff lists', () => {
    const [row] = readStaffList('\uFEFFFirst name,Last name,Work email,Job title,Department,Reports to\r\nBea,Fairley,Bea@Example.com,"Lead, Sales",Sales,Mia Wilson\r\n');
    expect(row).toEqual({ name: 'Bea Fairley', email: 'bea@example.com', role: 'Lead, Sales', team: 'Sales', chapter: '', manager: 'Mia Wilson' });
    expect(readStaffList('Item,Cost\nLunch,12')).toEqual([]);
  });
});

describe('org chart', () => {
  it('finds everyone below a manager, and survives a loop', () => {
    expect(topOfChart(people)).toEqual([boss]);
    expect(everyoneUnder(boss, people)).toHaveLength(by('Developer').length);
    const [a, b] = [{ ...people[0], manager: people[1].email }, { ...people[1], manager: people[0].email }];
    expect(everyoneUnder(a, [a, b])).toEqual([b]);
  });
  it('matches names, turns managers into addresses and never blanks a card', () => {
    const p = people[2];
    const { changes, unknown } = orgChanges(readStaffList(`Name,Role,Manager\n${p.name},,${boss.name}\nNobody Here,Dev,\n`), people);
    expect(changes).toEqual([expect.objectContaining({ id: p.id, role: p.role, manager: boss.email })]);
    expect(unknown).toEqual(['Nobody Here']);
  });
  it('answers questions about chapters, teams, managers and themes', () => {
    const dev = ask('show me the dev chapters breakdown', people)!;
    expect(dev.by).toBe('chapter');
    expect(new Set(dev.people.map((p) => p.chapter))).toEqual(new Set(['Dev: Front end', 'Dev: Mobile', 'Dev: Back end']));
    expect(ask('dev mobile', people)!.title).toBe('Dev: Mobile');
    expect(ask(`${boss.name}'s team`, people)!.people).toHaveLength(by('Developer').length);
    expect(ask('Who has Strategic in Design?', people)!.people.every((p) => p.chapter === 'Design' && p.ranking.slice(0, 10).includes('Strategic'))).toBe(true);
    expect(ask('what is the weather', people)).toBeNull();
  });
});

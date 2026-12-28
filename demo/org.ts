// The same 40 made-up people, plus what only the website demo shows: an org chart, chapters and earlier results.
import { demoPeople } from '../scripts/demo-people.mjs';
import type { Person } from '../lib/stats';
import type { Result } from '../lib/cards';
import { shuffled } from './sample-report';

// manager number: the numbers of the people who report to them
const REPORTS: Record<number, number[]> = {
  13: [6, 34, 20, 27],
  6: [36, 25],
  36: [1, 8, 15, 22, 29],
  25: [4, 11, 18, 32, 39],
  34: [7, 14, 21, 28, 35],
  20: [3],
  3: [10, 17, 24, 31, 38],
  27: [23, 33],
  23: [2, 9, 16, 30, 37],
  33: [5, 12, 19, 26, 40],
};
const DEV: Record<number, string> = { 1: 'Dev: Front end', 22: 'Dev: Front end', 8: 'Dev: Back end', 36: 'Dev: Back end', 15: 'Dev: Mobile', 29: 'Dev: Mobile' };
const CHAPTER: Record<string, string> = { Design: 'Design', 'Sales & Presales': 'Sales', 'People & Culture': 'People', Leadership: 'Leadership', 'Project Management': 'Delivery', 'Data & AI': 'Data' };
// Three people whose results are a year older here, so there is something to show as due again.
const YEAR_OLDER = [2, 11, 23];

const people = demoPeople();
export const base: Person[] = people.map((p, i) => {
  const id = i + 1;
  const boss = Object.entries(REPORTS).find(([, r]) => r.includes(id))?.[0];
  return {
    id,
    ...p,
    testDate: YEAR_OLDER.includes(id) ? p.testDate!.replace(/^\d+/, (y) => String(Number(y) - 1)) : p.testDate,
    hasReport: false,
    chapter: DEV[id] ?? (p.role === 'AI Engineer' ? 'Dev: AI' : CHAPTER[p.team]),
    manager: boss ? people[Number(boss) - 1].email : '',
  };
});

export const earlier: Record<number, Result[]> = {
  26: [
    { testDate: '2022-05-18', ranking: shuffled(people[25].ranking, [[6, 0], [2, 7], [12, 3], [1, 5]]) },
    { testDate: '2018-09-03', ranking: shuffled(people[25].ranking, [[9, 1], [0, 6], [14, 2], [4, 11]]) },
  ],
  8: [{ testDate: '2022-02-10', ranking: shuffled(people[7].ranking, [[5, 0], [3, 8]]) }],
};

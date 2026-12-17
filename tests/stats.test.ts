import { describe, expect, it } from 'vitest';
import { closestPairs, personDomainMix, similarity, themeCounts, signatureThemes, type Person } from '@/lib/stats';
import { THEME_NAMES } from '@/lib/strengths';

const mk = (id: number, team: string, top: string[]): Person => ({
  id, name: `P${id}`, email: `p${id}@example.com`, role: 'Dev', team, testDate: null,
  ranking: [...top, ...THEME_NAMES.filter((t) => !top.includes(t))],
});

const a = mk(1, 'A', ['Learner', 'Input', 'Analytical', 'Ideation', 'Strategic']);
const b = mk(2, 'A', ['Learner', 'Input', 'Analytical', 'Ideation', 'Context']);
const c = mk(3, 'B', ['Woo', 'Command', 'Activator', 'Positivity', 'Achiever']);

describe('stats', () => {
  it('domain mix sums to 1', () => {
    const m = personDomainMix(a);
    expect(Object.values(m).reduce((x, y) => x + y, 0)).toBeCloseTo(1);
  });
  it('similarity is 1 for identical people and higher for closer pairs', () => {
    expect(similarity(a, a)).toBeCloseTo(1);
    expect(similarity(a, b)).toBeGreaterThan(similarity(a, c));
  });
  it('closest pair is the two strategic thinkers', () => {
    const [top] = closestPairs([a, b, c]);
    expect([top.a.id, top.b.id].sort()).toEqual([1, 2]);
    expect(top.shared).toHaveLength(4);
  });
  it('counts top-5 themes', () => {
    const counts = themeCounts([a, b, c]);
    expect(counts.find((x) => x.theme === 'Learner')!.count).toBe(2);
  });
  it('signature themes favour what a team over-indexes on', () => {
    const sig = signatureThemes([c], [a, b, c]);
    expect(sig[0].lift).toBeGreaterThan(0);
  });
});

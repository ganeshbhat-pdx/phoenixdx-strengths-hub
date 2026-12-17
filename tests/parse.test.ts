import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { parseReportText, parseReportPdf } from '@/lib/parse';
import { THEME_NAMES } from '@/lib/strengths';

// A made-up ranking laid out the way the report's first page reads once extracted.
const FAKE = [...THEME_NAMES].reverse();
const fakeText = [
  'ALEX SAMPLE-PERSON | 03-09-2025',
  'Your CliftonStrengths 34 Results',
  'STRENGTHEN',
  ...FAKE.slice(0, 10).map((t, i) => `${i + 1}. ${t}`),
  'NAVIGATE',
  ...FAKE.slice(10).map((t, i) => `${i + 11}. ${t}`),
  'Later pages mention 1. Achiever again, which must be ignored. Thinking strategically is not a theme.',
].join('\n');

describe('parseReportText', () => {
  it('reads all 34 ranked themes, the name and the date', () => {
    const r = parseReportText(fakeText);
    expect(r.ranking).toEqual(FAKE);
    expect(r.kind).toBe('full34');
    expect(r.name).toBe('Alex Sample-Person');
    expect(r.testDate).toBe('2025-03-09');
  });

  it('handles a two-column layout flattened onto shared lines', () => {
    const lines = FAKE.slice(0, 10).map((t, i) => `${i + 1}. ${t}      ${i + 11}. ${FAKE[i + 10]}`);
    const rest = FAKE.slice(20).map((t, i) => `${i + 21}. ${t}`);
    const r = parseReportText([...lines, ...rest].join('\n'));
    expect(r.ranking).toEqual(FAKE);
  });

  it('reads a Top 5 report', () => {
    const r = parseReportText('1. Learner\n2. Input\n3. Self- Assurance\n4. Woo\n5. Focus\nSome other text');
    expect(r.ranking).toEqual(['Learner', 'Input', 'Self-Assurance', 'Woo', 'Focus']);
    expect(r.kind).toBe('top5');
  });

  it('returns an empty ranking for unrelated text', () => {
    expect(parseReportText('Quarterly report 1. Revenue 2. Costs').ranking).toEqual([]);
  });
});

// Optional check against a real report kept outside the repo: SAMPLE_REPORT=/path/to/report.pdf npm test
const sample = process.env.SAMPLE_REPORT;
describe.skipIf(!sample || !fs.existsSync(sample))('parseReportPdf (real report)', () => {
  it('extracts a complete ranking', async () => {
    const bytes = new Uint8Array(fs.readFileSync(sample!));
    const size = bytes.byteLength;
    const r = await parseReportPdf(bytes);
    expect(bytes.byteLength).toBe(size); // the caller's bytes must survive parsing so they can be stored
    expect(r.ranking).toHaveLength(34);
    expect(new Set(r.ranking).size).toBe(34);
    expect(r.name).toBeTruthy();
    expect(r.testDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

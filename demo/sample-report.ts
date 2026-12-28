import { VISITOR } from './store';

// A made-up result for the made-up visitor, chosen to give a clear closest match.
export const RANKING = 'Communication,Ideation,Strategic,Empathy,Learner,Individualization,Input,Positivity,Adaptability,Futuristic,Developer,Connectedness,Relator,Maximizer,Activator,Woo,Includer,Intellection,Arranger,Achiever,Analytical,Responsibility,Belief,Harmony,Context,Self-Assurance,Focus,Significance,Restorative,Command,Competition,Discipline,Deliberative,Consistency'.split(',');

/** Writes a small, valid PDF laid out like a ranked report, so the hub's real reader has something to read. */
export function sampleReport(): File {
  const text = (size: number, x: number, y: number, s: string) => `BT /F1 ${size} Tf ${x} ${y} Td (${s.replace(/[\\()]/g, '\\$&')}) Tj ET`;
  const lines = [
    text(20, 56, 780, 'Sample strengths report'),
    text(11, 56, 756, `${VISITOR.name.toUpperCase()} | 11-16-2026`),
    text(10, 56, 736, 'Made-up results for demonstration only.'),
    ...RANKING.map((t, i) => text(12, i < 17 ? 56 : 310, 700 - (i % 17) * 34, `${i + 1}. ${t}`)),
  ].join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${lines.length} >>\nstream\n${lines}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const at = objs.map((o, i) => {
    const start = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return start;
  });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new File([out], 'Sample strengths report.pdf', { type: 'application/pdf' });
}

import fs from 'node:fs';
import { getCurrentUser } from '@/lib/auth';
import { getEmployee } from '@/lib/db';
import { reportPath } from '@/lib/employees';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return bad('Please sign in.', 401);
  const row = getEmployee(Number((await params).id));
  const file = row?.report_file ? reportPath(row.report_file) : null;
  if (!row || !file || !fs.existsSync(file)) return bad('No report on file.', 404);
  const safe = row.name.replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-') || 'report';
  return new Response(fs.readFileSync(file), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${safe}-CliftonStrengths.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

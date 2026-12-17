import { getCurrentUser } from '@/lib/auth';
import { getEmployee } from '@/lib/db';
import { getReport } from '@/lib/storage';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return bad('Please sign in.', 401);
  const row = await getEmployee(Number((await params).id));
  const bytes = row?.report_file ? await getReport(row.report_file) : null;
  if (!row || !bytes) return bad('No report on file.', 404);
  const safe = row.name.replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-') || 'report';
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${safe}-CliftonStrengths.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

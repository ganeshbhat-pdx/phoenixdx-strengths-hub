import { getCurrentUser } from '@/lib/auth';
import { getEmployee } from '@/lib/db';
import { getFile } from '@/lib/storage';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return bad('Please sign in.', 401);
  const row = await getEmployee(Number((await params).id));
  const bytes = row?.photoFile ? await getFile(row.photoFile) : null;
  if (!bytes) return bad('No photo.', 404);
  return new Response(Buffer.from(bytes), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}

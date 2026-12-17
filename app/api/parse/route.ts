import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { parseReportPdf } from '@/lib/parse';
import { bad } from '@/lib/http';

export const runtime = 'nodejs';
const MAX_BYTES = 15 * 1024 * 1024;

/** Reads a report and returns what was found, without saving anything. */
export async function POST(req: Request) {
  if (!(await getCurrentUser())) return bad('Please sign in.', 401);
  const form = await req.formData();
  const file = form.get('report');
  if (!(file instanceof File)) return bad('Choose your CliftonStrengths PDF.');
  if (file.size > MAX_BYTES) return bad('That file is larger than 15 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') return bad('That file isn’t a PDF.');
  try {
    const parsed = await parseReportPdf(bytes);
    if (parsed.ranking.length < 5) {
      return bad('We couldn’t find a ranked list of themes in that PDF. You can enter your top five by hand instead.', 422);
    }
    return NextResponse.json(parsed);
  } catch {
    return bad('We couldn’t read that PDF. You can enter your top five by hand instead.', 422);
  }
}

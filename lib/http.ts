import 'server-only';
import { NextResponse } from 'next/server';

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Very small in-memory limiter for sign-in attempts (per process). */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max = 10, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}

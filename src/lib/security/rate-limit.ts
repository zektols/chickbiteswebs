import 'server-only';
import { NextResponse } from 'next/server';

/**
 * Lightweight fixed-window rate limiter.
 *
 * Memory-based, so on Vercel each serverless instance keeps its own window.
 * That still blunts bursts from a single client; for a strict global limit,
 * swap the store for Upstash Redis / Vercel KV behind the same function.
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

function clientKey(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  const ip = fwd?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  return ip;
}

/**
 * Returns a 429 response when the limit is exceeded, otherwise null.
 * @param name   endpoint name, e.g. "orders:create"
 * @param limit  max requests per window
 * @param windowMs window length in ms
 */
export function rateLimit(
  request: Request,
  name: string,
  limit: number,
  windowMs: number
): NextResponse | null {
  const now = Date.now();
  const key = `${name}:${clientKey(request)}`;
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return null;
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }
  return null;
}

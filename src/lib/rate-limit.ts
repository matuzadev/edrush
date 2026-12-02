import { NextRequest, NextResponse } from 'next/server';
import { lsClient } from '@/lib/db';

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 100;
const STRICT_WINDOW_MS = 300_000; // 5 minutes
const STRICT_MAX = 5;

let cleanupCounter = 0;

async function checkRateLimit(
  key: string,
  windowMs: number,
  maxRequests: number,
  errorMessage: string,
): Promise<null | NextResponse> {
  const now = Date.now();
  const expiresAt = now + windowMs;

  try {
    // Periodic cleanup of expired entries (every 10 calls)
    if (++cleanupCounter % 10 === 0) {
      await lsClient.execute({
        sql: 'DELETE FROM rate_limits WHERE expires_at < ?',
        args: [now],
      });
    }

    // Check existing entry
    const existing = await lsClient.execute({
      sql: 'SELECT count, expires_at FROM rate_limits WHERE key = ?',
      args: [key],
    });

    if (existing.rows.length > 0) {
      const row = existing.rows[0] as unknown as { count: number; expires_at: number };

      if (row.expires_at < now) {
        // Window expired, reset counter
        await lsClient.execute({
          sql: 'UPDATE rate_limits SET count = 1, expires_at = ? WHERE key = ?',
          args: [expiresAt, key],
        });
        return null;
      }

      if (row.count >= maxRequests) {
        const retryAfter = Math.ceil((row.expires_at - now) / 1000);
        return NextResponse.json(
          { error: errorMessage },
          { status: 429, headers: { 'Retry-After': String(retryAfter) } },
        );
      }

      // Increment counter within active window
      await lsClient.execute({
        sql: 'UPDATE rate_limits SET count = count + 1 WHERE key = ?',
        args: [key],
      });
      return null;
    }

    // New entry — first request in this window
    await lsClient.execute({
      sql: 'INSERT INTO rate_limits (key, count, expires_at) VALUES (?, 1, ?)',
      args: [key, expiresAt],
    });
    return null;
  } catch (err) {
    console.error('[rate-limit] DB error, fail-open:', err);
    return null; // Fail-open: never block users due to infra failure
  }
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

/**
 * Standard rate limiting: 100 requests per minute per IP.
 * Backed by Turso for distributed consistency across Vercel serverless instances.
 */
export async function rateLimit(request: NextRequest): Promise<null | NextResponse> {
  const ip = getClientIp(request);
  return checkRateLimit(
    `rl:${ip}`,
    WINDOW_MS,
    MAX_REQUESTS,
    'Muitas requisições. Tente novamente mais tarde.',
  );
}

/**
 * Strict rate limiting for sensitive endpoints (login, signup):
 * 5 attempts per 5 minutes per IP.
 */
export async function strictRateLimit(request: NextRequest): Promise<null | NextResponse> {
  const ip = getClientIp(request);
  return checkRateLimit(
    `strict:${ip}`,
    STRICT_WINDOW_MS,
    STRICT_MAX,
    'Muitas tentativas. Tente novamente em alguns minutos.',
  );
}
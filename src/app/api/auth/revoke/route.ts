import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { lsClient } from '@/lib/db';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const jti = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = now + 14 * 24 * 60 * 60 * 1000; // mesmo maxAge do JWT

  await lsClient.execute({
    sql: 'INSERT INTO revoked_tokens (jti, user_id, revoked_at, expires_at) VALUES (?, ?, ?, ?)',
    args: [jti, session.user.id, now, expiresAt],
  });

  return NextResponse.json({ success: true });
}
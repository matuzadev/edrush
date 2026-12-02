import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { lsClient } from '@/lib/db';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;

  // Coletar todos os dados do usuário em paralelo
  const [userRs, responsesRs, sessionsRs, messagesRs, settingsRs, crystalsRs, inventoryRs, postsRs] = await Promise.all([
    lsClient.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [userId] }),
    lsClient.execute({ sql: 'SELECT * FROM user_responses WHERE user_id = ?', args: [userId] }),
    lsClient.execute({ sql: 'SELECT * FROM study_sessions WHERE user_id = ?', args: [userId] }),
    lsClient.execute({ sql: 'SELECT * FROM messages WHERE sender_id = ? OR receiver_id = ?', args: [userId, userId] }),
    lsClient.execute({ sql: 'SELECT * FROM user_settings WHERE user_id = ?', args: [userId] }),
    lsClient.execute({ sql: 'SELECT * FROM crystal_transactions WHERE user_id = ?', args: [userId] }),
    lsClient.execute({ sql: 'SELECT * FROM user_inventory WHERE user_id = ?', args: [userId] }),
    lsClient.execute({ sql: 'SELECT * FROM posts WHERE user_id = ?', args: [userId] }),
  ]);

  const exportData = {
    exported_at: new Date().toISOString(),
    user: userRs.rows[0] ?? null,
    responses: responsesRs.rows,
    study_sessions: sessionsRs.rows,
    messages: messagesRs.rows,
    settings: settingsRs.rows[0] ?? null,
    crystal_transactions: crystalsRs.rows,
    inventory: inventoryRs.rows,
    posts: postsRs.rows,
  };

  // Log de auditoria
  await lsClient.execute({
    sql: 'INSERT INTO audit_logs (id, user_id, action, metadata, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    args: [
      crypto.randomUUID(),
      userId,
      'data_export',
      JSON.stringify({ record_counts: { responses: responsesRs.rows.length, sessions: sessionsRs.rows.length } }),
      null,
      Date.now(),
    ],
  }).catch(() => {}); // non-blocking

  return NextResponse.json(exportData);
}
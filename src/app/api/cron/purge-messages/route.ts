import { NextRequest, NextResponse } from 'next/server';
import { lsClient } from '@/lib/db';

export async function POST(req: NextRequest) {
  // Proteger com CRON_SECRET
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Purge mensagens mais antigas que o retention_days do usuário
    // Default 90 dias para usuários sem setting explícito
    const result = await lsClient.execute({
      sql: `DELETE FROM messages WHERE criado_em < datetime('now', '-90 days')
            AND sender_id NOT IN (
              SELECT user_id FROM user_settings WHERE message_retention_days > 90
            )`,
    });

    // Também purgar baseado em settings customizados
    await lsClient.execute({
      sql: `DELETE FROM messages m
            JOIN user_settings us ON m.sender_id = us.user_id
            WHERE m.criado_em < datetime('now', '-' || us.message_retention_days || ' days')`,
    });

    return NextResponse.json({
      success: true,
      deleted: (result.rowsAffected ?? 0),
    });
  } catch (err) {
    console.error('[cron/purge-messages] Error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
import crypto from 'crypto';
import { lsClient } from '@/lib/db';

export async function requestAccountDeletion(userId: string): Promise<string> {
  const id = crypto.randomUUID();
  const token = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = now + 24 * 60 * 60 * 1000; // 24h para confirmar

  await lsClient.execute({
    sql: 'INSERT INTO account_deletion_requests (id, user_id, confirmation_token, requested_at, expires_at) VALUES (?, ?, ?, ?, ?)',
    args: [id, userId, token, now, expiresAt],
  });

  return token;
}

export async function confirmAccountDeletion(userId: string, token: string): Promise<{ success: boolean; error?: string }> {
  const rs = await lsClient.execute({
    sql: 'SELECT id, expires_at, confirmed_at FROM account_deletion_requests WHERE user_id = ? AND confirmation_token = ?',
    args: [userId, token],
  });

  if (rs.rows.length === 0) {
    return { success: false, error: 'Token inválido' };
  }

  const row = rs.rows[0] as unknown as { id: string; expires_at: number; confirmed_at: number | null };

  if (row.confirmed_at) {
    return { success: false, error: 'Já confirmado' };
  }

  if (Date.now() > row.expires_at) {
    return { success: false, error: 'Token expirado' };
  }

  const now = Date.now();

  // Marcar como confirmado
  await lsClient.execute({
    sql: 'UPDATE account_deletion_requests SET confirmed_at = ? WHERE id = ?',
    args: [now, row.id],
  });

  // Soft delete: anonimizar dados pessoais
  await lsClient.execute({
    sql: `UPDATE users SET
      email = ?, nome = 'Conta Removida', bio = NULL, location = NULL,
      birthday = NULL, foto_url = NULL, senha_hash = NULL,
      atualizado_em = ?
      WHERE id = ?`,
    args: [`deleted_${crypto.randomUUID()}@removed.local`, new Date().toISOString(), userId],
  });

  // Revogar todos os tokens
  await lsClient.execute({
    sql: 'INSERT INTO revoked_tokens (jti, user_id, revoked_at, expires_at) VALUES (?, ?, ?, ?)',
    args: [crypto.randomUUID(), userId, now, now + 14 * 24 * 60 * 60 * 1000],
  });

  // Marcar como processado
  await lsClient.execute({
    sql: 'UPDATE account_deletion_requests SET processed_at = ? WHERE id = ?',
    args: [now, row.id],
  });

  return { success: true };
}
import crypto from 'crypto';
import { lsClient } from '@/lib/db';

export type AuditAction =
  | 'login' | 'logout' | 'data_export' | 'account_delete_request'
  | 'account_delete_confirm' | 'profile_view' | 'admin_grant'
  | 'privacy_update' | 'password_change';

export async function logAudit(params: {
  userId?: string;
  action: AuditAction;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  try {
    await lsClient.execute({
      sql: 'INSERT INTO audit_logs (id, user_id, action, target_type, target_id, metadata, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      args: [
        crypto.randomUUID(),
        params.userId ?? null,
        params.action,
        params.targetType ?? null,
        params.targetId ?? null,
        params.metadata ? JSON.stringify(params.metadata) : null,
        params.ipAddress ?? null,
        Date.now(),
      ],
    });
  } catch (err) {
    console.error('[audit-log] Failed to write:', err);
    // Non-blocking: nunca falhar request por causa de audit log
  }
}
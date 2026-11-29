import { NextResponse } from 'next/server';

/**
 * ⚠️ ENDPOINT TEMPORÁRIO DE DIAGNÓSTICO — REMOVER APÓS RESOLVER
 * Verifica quais variáveis de ambiente estão configuradas em produção
 * sem expor valores sensíveis (apenas presença/ausência e metadados).
 */
export async function GET() {
  const check = (name: string) => {
    const val = process.env[name];
    if (!val) return { present: false, length: 0 };
    return { present: true, length: val.length, prefix: val.slice(0, 4) + '...' };
  };

  const vars = {
    NEXTAUTH_SECRET: check('NEXTAUTH_SECRET'),
    NEXTAUTH_URL: check('NEXTAUTH_URL'),
    TURSO_DB_URL: check('TURSO_DB_URL'),
    TURSO_DATABASE_URL: check('TURSO_DATABASE_URL'),
    EDRUSH_TURSO_DATABASE_URL: check('EDRUSH_TURSO_DATABASE_URL'),
    TURSO_AUTH_TOKEN: check('TURSO_AUTH_TOKEN'),
    EDRUSH_TURSO_AUTH_TOKEN: check('EDRUSH_TURSO_AUTH_TOKEN'),
    VERCEL: check('VERCEL'),
    NODE_ENV: { value: process.env.NODE_ENV },
  };

  // Testar conexão com o banco
  let dbStatus: { ok: boolean; error?: string; latencyMs?: number } = { ok: false };
  try {
    const { db } = await import('@/lib/db');
    const start = Date.now();
    await db.execute({ sql: 'SELECT 1' });
    dbStatus = { ok: true, latencyMs: Date.now() - start };
  } catch (err) {
    dbStatus = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  return NextResponse.json({ vars, dbStatus }, { status: 200 });
}
import { NextResponse } from 'next/server';

/**
 * Endpoint de diagnóstico temporário para autenticação via email/senha.
 * ⚠️ REMOVER APÓS ESTABILIZAR — expõe estado de variáveis sensíveis.
 *
 * Uso: acesse https://edrush.vercel.app/api/diagnose após o deploy.
 */
export async function GET() {
  const mask = (value: string | undefined): string => {
    if (!value) return '❌ NÃO DEFINIDA';
    if (value.length <= 8) return `✅ definida (${value.length} chars)`;
    return `✅ ${value.slice(0, 4)}...${value.slice(-4)} (${value.length} chars)`;
  };

  const nextauthUrl = process.env.NEXTAUTH_URL?.trim();
  const nextauthSecret = process.env.NEXTAUTH_SECRET?.trim();
  const tursoDbUrl = process.env.TURSO_DB_URL?.trim();
  const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();

  const expectedDomain = 'https://edrush.vercel.app';
  const urlMismatch = nextauthUrl && nextauthUrl !== expectedDomain;

  const diagnosis = {
    timestamp: new Date().toISOString(),
    nodeEnv: process.env.NODE_ENV,
    vercel: Boolean(process.env.VERCEL),
    environment: {
      NEXTAUTH_URL: {
        value: nextauthUrl || '❌ NÃO DEFINIDA',
        expected: expectedDomain,
        mismatch: urlMismatch ? `⚠️ ESPERADO: ${expectedDomain}` : '✅ correto',
      },
      NEXTAUTH_SECRET: mask(nextauthSecret),
      TURSO_DB_URL: mask(tursoDbUrl),
      TURSO_AUTH_TOKEN: mask(tursoAuthToken),
    },
    checks: [
      !nextauthUrl && '❌ NEXTAUTH_URL está vazia ou não definida',
      urlMismatch && `❌ NEXTAUTH_URL="${nextauthUrl}" não corresponde a "${expectedDomain}"`,
      !nextauthSecret && '❌ NEXTAUTH_SECRET não definido',
      !tursoDbUrl && '❌ TURSO_DB_URL não definido',
      !tursoAuthToken && '❌ TURSO_AUTH_TOKEN não definido',
    ].filter(Boolean),
    resolution: [] as string[],
  };

  if (!nextauthUrl) {
    diagnosis.resolution.push(
      '1. Na Vercel: Settings → Environment Variables → adicione NEXTAUTH_URL = https://edrush.vercel.app'
    );
  } else if (urlMismatch) {
    diagnosis.resolution.push(
      `1. Na Vercel: edite NEXTAUTH_URL de "${nextauthUrl}" para "${expectedDomain}"`
    );
  }
  if (!nextauthSecret) {
    diagnosis.resolution.push(
      '2. Gere NEXTAUTH_SECRET com: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64\'))"'
    );
  }
  if (diagnosis.checks.length === 0) {
    diagnosis.resolution.push(
      '✅ Todas as variáveis estão configuradas corretamente.',
      'Se o login ainda falhar, verifique os logs da Vercel para detalhes.'
    );
  }

  return NextResponse.json(diagnosis, { status: 200 });
}
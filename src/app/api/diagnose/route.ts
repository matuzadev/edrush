import { NextResponse } from 'next/server';
import { authOptions } from '@/auth';

/**
 * Endpoint de diagnóstico temporário para OAuth do Google.
 * ⚠️ REMOVER APÓS RESOLVER O PROBLEMA — expõe configuração sensível.
 *
 * Uso: acesse https://edrush.vercel.app/api/diagnose após o deploy.
 * Retorna o estado das variáveis de ambiente e configuração do NextAuth
 * sem expor valores completos (apenas prefixos/sufixos para validação).
 */
export async function GET() {
  const mask = (value: string | undefined): string => {
    if (!value) return '❌ NÃO DEFINIDA';
    if (value.length <= 8) return `✅ definida (${value.length} chars)`;
    return `✅ ${value.slice(0, 4)}...${value.slice(-4)} (${value.length} chars)`;
  };

  const nextauthUrl = process.env.NEXTAUTH_URL?.trim();
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const nextauthSecret = process.env.NEXTAUTH_SECRET?.trim();
  const tursoDbUrl = process.env.TURSO_DB_URL?.trim();
  const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();

  // Verificar se NEXTAUTH_URL corresponde ao domínio esperado
  const expectedDomain = 'https://edrush.vercel.app';
  const urlMismatch = nextauthUrl && nextauthUrl !== expectedDomain;

  // Verificar se Google Provider está configurado
  let googleProviderConfigured = false;
  try {
    googleProviderConfigured = authOptions.providers.some(
      (p) => p.id === 'google'
    );
  } catch {
    // Se falhar, o próprio import é o problema
  }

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
      GOOGLE_CLIENT_ID: mask(googleClientId),
      GOOGLE_CLIENT_SECRET: mask(googleClientSecret),
      TURSO_DB_URL: mask(tursoDbUrl),
      TURSO_AUTH_TOKEN: mask(tursoAuthToken),
    },
    nextauth: {
      googleProviderConfigured,
      callbackUrl: nextauthUrl
        ? `${nextauthUrl}/api/auth/callback/google`
        : '❌ NÃO PODE SER GERADA (NEXTAUTH_URL ausente)',
    },
    checks: [
      !nextauthUrl && '❌ NEXTAUTH_URL está vazia ou não definida',
      urlMismatch && `❌ NEXTAUTH_URL="${nextauthUrl}" não corresponde a "${expectedDomain}"`,
      !googleClientId && '❌ GOOGLE_CLIENT_ID não definido',
      !googleClientSecret && '❌ GOOGLE_CLIENT_SECRET não definido',
      !nextauthSecret && '❌ NEXTAUTH_SECRET não definido',
      !tursoDbUrl && '❌ TURSO_DB_URL não definido',
      !tursoAuthToken && '❌ TURSO_AUTH_TOKEN não definido',
      !googleProviderConfigured && '❌ Google Provider não encontrado em authOptions',
    ].filter(Boolean),
    resolution: [] as string[],
  };

  // Gerar instruções de resolução baseadas nos problemas encontrados
  if (!nextauthUrl) {
    diagnosis.resolution.push(
      '1. Na Vercel: Settings → Environment Variables → adicione NEXTAUTH_URL = https://edrush.vercel.app'
    );
  } else if (urlMismatch) {
    diagnosis.resolution.push(
      `1. Na Vercel: edite NEXTAUTH_URL de "${nextauthUrl}" para "${expectedDomain}"`
    );
  }
  if (!googleClientId || !googleClientSecret) {
    diagnosis.resolution.push(
      '2. Verifique se GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET estão definidos no ambiente Production'
    );
  }
  if (!nextauthSecret) {
    diagnosis.resolution.push(
      '3. Gere NEXTAUTH_SECRET com: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64\'))"'
    );
  }
  if (diagnosis.checks.length === 0) {
    diagnosis.resolution.push(
      '✅ Todas as variáveis estão configuradas corretamente.',
      'O problema pode estar em:',
      '- Redirect URI não registrada no Google Cloud Console (deve ser exatamente: ' +
        diagnosis.nextauth.callbackUrl + ')',
      '- Google Cloud Consent Screen não publicado (status "Testing" exige adicionar test users)',
      '- Deploy antigo na Vercel (faça Redeploy após alterar variáveis de ambiente)'
    );
  }

  return NextResponse.json(diagnosis, { status: 200 });
}
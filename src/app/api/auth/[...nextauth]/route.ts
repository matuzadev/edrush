import NextAuth from 'next-auth';
import { authOptions } from '@/auth';
import type { NextRequest } from 'next/server';

// Fix crítico para Next.js 16 + next-auth v4 na Vercel:
// O Next.js 16 mudou como X-Forwarded-Host/Proto são propagados em serverless.
// O next-auth v4 lê esses headers para montar a redirect_uri no token exchange,
// mas eles podem divergir da URL usada na fase de autorização → Google rejeita
// com OAuthCallback ("URL de retorno não autorizada").
// Solução: injetar NEXTAUTH_URL via env ANTES de criar o handler, e garantir
// que os headers forwarded estejam consistentes com o domínio canônico.
const CANONICAL_URL = process.env.NEXTAUTH_URL?.trim() || '';

if (CANONICAL_URL && !process.env.NEXTAUTH_URL) {
  process.env.NEXTAUTH_URL = CANONICAL_URL;
}

// Criar handler UMA VEZ no módulo — next-auth v4 cacheia estado interno.
// Recriar a cada request causa perda de PKCE/state cookies → OAuthCallback.
const { handlers } = NextAuth(authOptions);

// Wrapper que normaliza headers forwarded antes de delegar ao next-auth.
async function withPatchedHeaders(req: NextRequest, ctx: unknown) {
  if (CANONICAL_URL) {
    try {
      const url = new URL(CANONICAL_URL);
      req.headers.set('x-forwarded-host', url.host);
      req.headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
    } catch {
      // Se CANONICAL_URL for inválida, seguir com headers originais
    }
  }
  return handlers[req.method as keyof typeof handlers](req, ctx);
}

export const GET = withPatchedHeaders;
export const POST = withPatchedHeaders;

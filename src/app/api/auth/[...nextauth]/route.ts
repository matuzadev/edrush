import NextAuth from 'next-auth';
import { authOptions } from '@/auth';
import type { NextRequest } from 'next/server';

// Fix crítico para Next.js 16 + next-auth v4: o Next.js 16 alterou como
// X-Forwarded-Host é propagado em ambientes serverless (Vercel Edge/Node).
// O next-auth v4 usa esse header para montar a redirect_uri no token exchange,
// mas ele pode divergir da URL usada na fase de autorização → Google rejeita
// com "URL de retorno não autorizada" / OAuthCallback.
// Solução: sobrescrever os headers de forwarded antes de passar ao handler,
// garantindo consistência entre authorization request e token exchange.
const NEXTAUTH_URL = process.env.NEXTAUTH_URL?.trim() || '';

function patchForwardedHeaders(req: NextRequest): NextRequest {
  if (!NEXTAUTH_URL) return req;

  try {
    const url = new URL(NEXTAUTH_URL);
    // Clonar headers para evitar mutação do request original
    const headers = new Headers(req.headers);
    headers.set('x-forwarded-host', url.host);
    headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
    // Criar novo request com headers corrigidos
    return new NextRequest(req.url, {
      method: req.method,
      headers,
      body: req.body,
      signal: req.signal,
    });
  } catch {
    return req;
  }
}

async function patchedHandler(req: NextRequest, ctx?: unknown) {
  const patchedReq = patchForwardedHeaders(req);
  // next-auth v4 exporta um handler que aceita (req, ctx)
  const handler = NextAuth(authOptions);
  return handler(patchedReq, ctx);
}

export { patchedHandler as GET, patchedHandler as POST };

import NextAuth from 'next-auth';
import { authOptions } from '@/auth';

// Handler padrão do next-auth v4 para App Router.
// A resolução correta da redirect_uri na Vercel é garantida via
// NEXTAUTH_URL (com fallback para VERCEL_URL) no auth.ts.
// Nota: AUTH_TRUST_HOST é exclusivo do next-auth v5 — NÃO funciona na v4.
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

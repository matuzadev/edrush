import NextAuth from 'next-auth';
import { authOptions } from '@/auth';

// Handler padrão do next-auth v4 para App Router.
// A correção de headers forwarded para Next.js 16 + Vercel é feita via
// AUTH_TRUST_HOST e NEXTAUTH_URL no auth.ts — o next-auth v4 respeita
// essas variáveis para montar a redirect_uri correta no token exchange.
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

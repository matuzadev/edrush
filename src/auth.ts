import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { db } from '@/lib/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { grantFounderBadge, grantWelcomeBadge } from '@/lib/welcome-rewards';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { DUMMY_BCRYPT_HASH, maskEmail } from '@/lib/sanitize';

// Mensagem genérica para erros de autenticação. Não diferenciar
// "usuário não existe" vs "senha incorreta" evita enumeração de e-mails.
const AUTH_ERROR_GENERIC = 'E-mail ou senha inválidos';
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';

if (!googleClientId || !googleClientSecret) {
  console.error('[AUTH] Google OAuth configuration is incomplete', {
    googleClientIdConfigured: Boolean(googleClientId),
    googleClientSecretConfigured: Boolean(googleClientSecret),
  });
} else {
  console.log('[AUTH] Google OAuth credentials loaded:', {
    clientIdPrefix: googleClientId.slice(0, 12) + '...',
    secretLength: googleClientSecret.length,
    secretPrefix: googleClientSecret.slice(0, 4) + '...',
  });
}

// Failsafe: detecta NEXTAUTH_SECRET ausente/placeholder. Em vez de travar o
// build (que roda com NODE_ENV=production), trava apenas em RUNTIME — no
// primeiro request de auth, via callback abaixo.
function assertNextAuthSecretSafe(): void {
  if (process.env.NODE_ENV !== 'production') return;
  const s = process.env.NEXTAUTH_SECRET;
  if (!s || s === 'gere-com-openssl-rand-base64-32' || s.length < 32) {
    throw new Error(
      'NEXTAUTH_SECRET ausente ou com valor placeholder. ' +
        'Gere com: openssl rand -base64 32',
    );
  }
}

// Resolver NEXTAUTH_URL de forma robusta na Vercel — o next-auth v4 usa
// essa variável para montar a redirect_uri enviada ao Google. Se estiver
// ausente ou errada, o Google rejeita o callback com "URL de retorno não autorizada".
const resolvedNextAuthUrl =
  process.env.NEXTAUTH_URL?.trim() ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');

if (!resolvedNextAuthUrl && process.env.NODE_ENV === 'production') {
  console.error(
    '[AUTH] NEXTAUTH_URL e VERCEL_URL ausentes — OAuth vai falhar. ' +
      'Defina NEXTAUTH_URL=https://edrush.vercel.app na Vercel.',
  );
}

export const authOptions: NextAuthOptions = {
  // next-auth v4 não suporta trustHost (apenas v5/Beta). A confiança no host
  // é garantida via NEXTAUTH_URL explícito + fallback para VERCEL_URL acima.
  debug: process.env.NODE_ENV !== 'production',
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      allowDangerousEmailAccountLinking: true,
      // Forçar parâmetros de autorização sem sobrescrever redirect_uri —
      // o next-auth v4 monta a redirect_uri internamente e passar ela
      // manualmente nos params causa mismatch no token exchange.
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),
    CredentialsProvider({
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Senha', type: 'password' },
      },
      async authorize(credentials) {
        assertNextAuthSecretSafe();
        if (!credentials?.email || !credentials?.password) {
          throw new Error(AUTH_ERROR_GENERIC);
        }

        const email = (credentials.email as string).toLowerCase().trim();
        const password = credentials.password as string;

        const result = await db.query.users.findFirst({
          where: eq(users.email, email),
        });

        // Sempre roda bcrypt.compare — mesmo quando usuário não existe — contra
        // um hash dummy. Isso elimina o oracle de tempo entre "não existe" e
        // "senha errada", e a mensagem de erro é a mesma nos dois casos.
        const hashToCheck = result?.senha_hash || DUMMY_BCRYPT_HASH;
        const isPasswordValid = await bcrypt.compare(password, hashToCheck);

        if (!result) {
          throw new Error(AUTH_ERROR_GENERIC);
        }

        if (!isPasswordValid) {
          throw new Error(AUTH_ERROR_GENERIC);
        }

        if (!result.senha_hash) {
          throw new Error(AUTH_ERROR_GENERIC);
        }

        await grantFounderBadge(result.id, result.email);

        return {
          id: result.id,
          email: result.email,
          name: result.nome,
          image: result.foto_url,
          onboardingCompleted: (result.onboarding_completed ?? 0) === 1,
          concursoSlug: result.selected_concurso_slug ?? null,
        };
      },
    }),
  ],
  events: {
    // next-auth v4 SignInEvent tem shape: { user, account, profile, isNewUser }
    // NÃO tem campo `success` — isso é da v5/Beta. Usar apenas campos existentes.
    async signIn({ user, account, isNewUser }) {
      console.log('[AUTH EVENT] signIn:', {
        provider: account?.provider,
        hasUser: Boolean(user),
        isNewUser: isNewUser ?? false,
      });
    },
    async session({ session }) {
      if (!session) {
        console.error('[AUTH EVENT] session: sessão vazia após login');
      }
    },
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'google') {
        // Diagnóstico detalhado para identificar causa raiz do OAuthCallback
        const nextauthSecret = process.env.NEXTAUTH_SECRET;
        const nextauthUrl = process.env.NEXTAUTH_URL;
        console.log('[AUTH] Google signIn callback START:', {
          hasEmail: Boolean(user.email),
          hasAccount: Boolean(account),
          hasProfile: Boolean(profile),
          emailVerified: typeof profile === 'object' && profile !== null && 'email_verified' in profile
            ? (profile as Record<string, unknown>).email_verified
            : 'FIELD_MISSING',
          profileKeys: typeof profile === 'object' && profile !== null ? Object.keys(profile) : [],
          nextauthSecretPresent: Boolean(nextauthSecret),
          nextauthSecretLength: nextauthSecret?.length ?? 0,
          nextauthSecretIsPlaceholder: nextauthSecret === 'gere-com-openssl-rand-base64-32',
          nextauthUrl: nextauthUrl || 'AUSENTE',
          nodeEnv: process.env.NODE_ENV,
          vercel: Boolean(process.env.VERCEL),
        });

        if (!user.email) {
          console.error('[AUTH] Google signIn REJEITADO: email ausente');
          return false;
        }

        // email_verified pode estar ausente em alguns fluxos OAuth do Google.
        // Aceitamos o login mesmo sem o campo — o Google já validou a conta
        // ao exibir a tela de consentimento. Rejeitar aqui causa OAuthCallback
        // silencioso e impossível de diagnosticar pelo usuário final.
        if (typeof profile === 'object' && profile !== null && 'email_verified' in profile && profile.email_verified === false) {
          console.error('[AUTH] Google signIn REJEITADO: email_verified explicitamente false');
          return false;
        }

        try {
          const email = user.email.toLowerCase().trim();
          const existingUser = await db.query.users.findFirst({
            where: eq(users.email, email),
          });

          const userId = existingUser?.id || crypto.randomUUID();
          if (!existingUser) {
            const now = new Date().toISOString();
            await db.insert(users).values({
              id: userId,
              email,
              nome: user.name || '',
              foto_url: user.image || '',
              provider: 'google',
              provider_id: user.id,
              xp: 50,
              crystals: 500,
              criado_em: now,
              atualizado_em: now,
            });
            await grantWelcomeBadge(userId);
            user.onboardingCompleted = false;
            user.concursoSlug = null;
          } else {
            if (existingUser.provider !== 'google' || existingUser.provider_id !== user.id) {
              await db
                .update(users)
                .set({
                  provider: 'google',
                  provider_id: user.id,
                  atualizado_em: new Date().toISOString(),
                })
                .where(eq(users.id, userId));
            }
            user.onboardingCompleted = (existingUser.onboarding_completed ?? 0) === 1;
            user.concursoSlug = existingUser.selected_concurso_slug ?? null;
          }
          await grantFounderBadge(userId, email);
          user.id = userId;
        } catch (error) {
          // Log detalhado do erro para diagnóstico do OAuthCallback
          const err = error as Error & { code?: string; cause?: unknown };
          console.error('[AUTH] Google signIn EXCEPTION:', {
            email: maskEmail(user.email),
            errorMessage: err?.message ?? String(error),
            errorCode: err?.code,
            errorName: err?.name,
            errorStack: err?.stack?.split('\n').slice(0, 5).join(' | '),
            hasCause: Boolean(err?.cause),
            causeMessage: err?.cause instanceof Error ? err.cause.message : undefined,
          });
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, account, trigger }) {
      if (user) {
        token.id = user.id;
        token.onboardingCompleted = user.onboardingCompleted ?? false;
        token.concursoSlug = user.concursoSlug ?? null;
      }
      if (account) {
        token.provider = account.provider;
        token.googleEmailVerified = account.provider === 'google';
      }
      // Atualizar token quando session.update() for chamado (pós-onboarding).
      // Guard contra token.id undefined — pode ocorrer em edge cases de
      // refresh antes do primeiro signIn completar. Sem guard, eq() recebe
      // undefined e Drizzle gera query quebrada silenciosamente.
      if (trigger === 'update' && token.id) {
        const dbUser = await db.query.users.findFirst({
          where: eq(users.id, token.id),
        });
        token.onboardingCompleted = (dbUser?.onboarding_completed ?? 0) === 1;
        token.concursoSlug = dbUser?.selected_concurso_slug ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        // Fallback para string vazia evita que consumidores recebam
        // undefined tipado como string (quebra type safety do augmentation).
        session.user.id = token.id ?? '';
        session.user.provider = token.provider;
        session.user.googleEmailVerified = token.googleEmailVerified === true;
        session.user.onboardingCompleted = token.onboardingCompleted ?? false;
        session.user.concursoSlug = token.concursoSlug ?? null;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/login',
    error: '/auth/login',
  },
  session: {
    strategy: 'jwt',
    // 14 dias é o sweet spot — JWT comprometido não fica 30d ativo, e o
    // usuário não precisa logar toda semana. Considerar revogação stateful
    // (tabela revoked_jwt) se precisar invalidar antes do TTL.
    maxAge: 14 * 24 * 60 * 60,
  },
  cookies: {
    // Cookies da sessão sempre Secure em prod. SameSite=lax mitiga CSRF
    // (mantendo navegação cross-site para autenticação Google).
    sessionToken: {
      name: process.env.NODE_ENV === 'production'
        ? '__Secure-next-auth.session-token'
        : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
};

// Cost factor 12 — recomendação OWASP 2024+ contra GPUs modernas. Custa ~250ms
// por hash em servidor médio (aceitável para login não-massivo).
const BCRYPT_COST = 12;

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(BCRYPT_COST);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

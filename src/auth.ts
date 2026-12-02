import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { db, lsClient } from '@/lib/db';
import { users, accounts } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { grantFounderBadge } from '@/lib/welcome-rewards';
import bcrypt from 'bcryptjs';
import { DUMMY_BCRYPT_HASH } from '@/lib/sanitize';
import crypto from 'crypto';

// Mensagem genérica para erros de autenticação. Não diferenciar
// "usuário não existe" vs "senha incorreta" evita enumeração de e-mails.
const AUTH_ERROR_GENERIC = 'E-mail ou senha inválidos';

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

export const authOptions: NextAuthOptions = {
  debug: process.env.NODE_ENV !== 'production',
  providers: [
    // Google OAuth — só habilitado quando as credenciais existem.
    // Em dev/test sem GOOGLE_CLIENT_ID, o provider é ignorado silenciosamente.
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_SECRET,
            // authorization params otimizados: prompt=select_account força escolha
            // mesmo com sessão ativa; access_type=offline garante refresh_token.
            authorization: {
              params: {
                prompt: 'select_account',
                access_type: 'offline',
                response_type: 'code',
              },
            },
          }),
        ]
      : []),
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
    async signIn({ user, account, profile, isNewUser }) {
      console.log('[AUTH EVENT] signIn:', {
        provider: account?.provider,
        hasUser: Boolean(user),
        isNewUser: isNewUser ?? false,
      });

      // ── Account Linking para Google OAuth ──────────────────────────────
      // Quando um usuário faz login via Google:
      // 1. Se já existe conta com mesmo email → vincula o provider Google à conta existente
      // 2. Se é novo → cria usuário + account record
      // Isso permite que usuários com conta email/senha também usem Google (mesmo email).
      if (account?.provider === 'google' && user?.email) {
        const email = user.email.toLowerCase().trim();
        const now = new Date().toISOString();

        // Verifica se já existe account vinculada a este provider+providerAccountId
        const existingAccount = await db.query.accounts.findFirst({
          where: and(
            eq(accounts.provider, 'google'),
            eq(accounts.provider_account_id, account.providerAccountId),
          ),
        });

        if (!existingAccount) {
          // Busca usuário existente por email
          const existingUser = await db.query.users.findFirst({
            where: eq(users.email, email),
          });

          let userId: string;

          if (existingUser) {
            // Account linking: vincula Google ao usuário existente
            userId = existingUser.id;
            // Atualiza foto se não tiver
            if (!existingUser.foto_url && user.image) {
              await db.update(users)
                .set({ foto_url: user.image, atualizado_em: now })
                .where(eq(users.id, existingUser.id));
            }
            console.log('[AUTH] Account linked: Google → existing user', userId);
          } else {
            // Novo usuário via Google
            userId = crypto.randomUUID();
            await db.insert(users).values({
              id: userId,
              email,
              nome: user.name || profile?.name || email.split('@')[0],
              foto_url: user.image || (profile as Record<string, unknown>)?.picture as string | null || null,
              provider: 'google',
              criado_em: now,
              atualizado_em: now,
            });
            console.log('[AUTH] New user created via Google:', userId);
          }

          // Cria o account record vinculando provider ao usuário
          await db.insert(accounts).values({
            user_id: userId,
            type: 'oauth',
            provider: 'google',
            provider_account_id: account.providerAccountId,
            refresh_token: account.refresh_token ?? null,
            access_token: account.access_token ?? null,
            expires_at: account.expires_at ?? null,
            token_type: account.token_type ?? null,
            scope: account.scope ?? null,
            id_token: account.id_token ?? null,
            session_state: account.session_state ?? null,
            criado_em: now,
          });

          // Garante que o user object retornado tenha o ID correto
          user.id = userId;
        } else {
          // Account já existe — apenas atualiza tokens se necessário
          user.id = existingAccount.user_id;
          if (account.access_token || account.refresh_token) {
            await db.update(accounts)
              .set({
                access_token: account.access_token ?? undefined,
                refresh_token: account.refresh_token ?? undefined,
                expires_at: account.expires_at ?? undefined,
                id_token: account.id_token ?? undefined,
              })
              .where(eq(accounts.id, existingAccount.id));
          }
        }

        // Concede badge de fundador para novos usuários Google também
        await grantFounderBadge(user.id, user.email);
      }
    },
    async session({ session }) {
      if (!session) {
        console.error('[AUTH EVENT] session: sessão vazia após login');
      }
    },
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Verificar se token foi revogado
      if (token.jti) {
        try {
          const rs = await lsClient.execute(
            'SELECT 1 FROM revoked_tokens WHERE jti = ? LIMIT 1',
            [String(token.jti)],
          );
          if (rs.rows.length > 0) {
            throw new Error('Token revoked');
          }
        } catch (err) {
          if ((err as Error).message === 'Token revoked') throw err;
          console.error('[auth] Failed to check token revocation:', err);
        }
      }

      if (user) {
        token.id = user.id;
        token.onboardingCompleted = user.onboardingCompleted ?? false;
        token.concursoSlug = user.concursoSlug ?? null;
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
    // (mantendo navegação cross-site para autenticação).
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

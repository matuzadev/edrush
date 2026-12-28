'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { NotificationBell } from '@/components/NotificationBell';
import { UserMenu } from '@/components/UserMenu';
import { ChevronLeft, Zap } from 'lucide-react';

interface UnifiedNavbarProps {
  /** Título opcional exibido após o logo (ex: "Meu Perfil", "Loja") */
  title?: string;
  /** Se true, exibe botão de voltar à esquerda do logo */
  showBack?: boolean;
  /** URL de retorno padrão /dashboard */
  backHref?: string;
  /** Conteúdo extra à direita, antes dos ícones de usuário */
  rightSlot?: React.ReactNode;
  /** Callback de logout — se omitido, usa signOut padrão */
  onLogout?: () => void;
}

/**
 * Navbar unificada do dashboard — paleta EdRush 2026:
 * fundo #070b08 com blur, logo em gradiente lima→verde, CTA lima.
 * Mantém a API anterior (title, showBack, backHref, rightSlot, onLogout).
 */
export function UnifiedNavbar({
  title,
  showBack = false,
  backHref = '/dashboard',
  rightSlot,
  onLogout,
}: UnifiedNavbarProps) {
  const { data: session, status } = useSession();
  const isAuthenticated = status === 'authenticated' && !!session?.user;

  const handleLogout = async () => {
    if (onLogout) {
      onLogout();
      return;
    }
    const { signOut } = await import('next-auth/react');
    await signOut({ callbackUrl: '/auth/login' });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[rgba(184,230,46,0.12)] bg-[rgba(7,11,8,0.88)] backdrop-blur-xl">
      <nav
        aria-label="Navegação principal"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-3">
          {showBack && (
            <Link
              href={backHref}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(184,230,46,0.14)] text-[#9db09a] transition hover:border-[rgba(184,230,46,0.35)] hover:text-white"
              aria-label="Voltar"
            >
              <ChevronLeft size={18} />
            </Link>
          )}

          <Link
            href={isAuthenticated ? '/dashboard' : '/'}
            className="group flex shrink-0 items-center gap-2.5 no-underline"
            aria-label="EdRush — dashboard"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a] shadow-[0_8px_24px_-8px_rgba(184,230,46,0.7)] transition-transform group-hover:scale-105 group-hover:-rotate-6">
              <Zap size={17} aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              Ed<span className="text-[#b8e62e]">Rush</span>
            </span>
          </Link>

          {title && (
            <>
              <span className="hidden text-[#9db09a] sm:inline" aria-hidden="true">·</span>
              <span className="hidden truncate text-sm font-semibold text-[#d4f26a] sm:inline">
                {title}
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {rightSlot}

          {isAuthenticated ? (
            <>
              <NotificationBell />
              <UserMenu onLogout={handleLogout} />
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="hidden text-sm font-semibold text-[#9db09a] transition hover:text-white sm:inline-block"
              >
                Entrar
              </Link>
              <Link href="/auth/signup" className="ed-btn-primary !px-4 !py-2 !text-sm">
                Criar conta
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

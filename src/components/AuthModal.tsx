'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
  X,
  Zap,
} from 'lucide-react';

export type AuthMode = 'login' | 'signup';

type AuthModalProps = {
  open: boolean;
  initialMode?: AuthMode;
  onClose: () => void;
};

const MODES: { id: AuthMode; label: string; heading: string; sub: string }[] = [
  {
    id: 'login',
    label: 'Entrar',
    heading: 'Bem-vindo de volta',
    sub: 'Entre para continuar sua jornada de estudos.',
  },
  {
    id: 'signup',
    label: 'Criar conta',
    heading: 'Crie sua conta grátis',
    sub: 'Comece sua preparação hoje mesmo. Sem cartão.',
  },
];

/**
 * Popup de autenticação usado na home (sem sair da página).
 * Reutiliza exatamente a lógica das páginas completas:
 *  - login:  signIn('credentials', { redirect: false }) -> /dashboard
 *  - signup: POST /api/auth/register + signIn -> /dashboard/onboarding?registered=true
 *            (se o signIn falhar, cai em /auth/login?registered=true)
 */
export default function AuthModal({ open, initialMode = 'login', onClose }: AuthModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const returnFocusRef = useRef<Element | null>(null);

  const switchMode = useCallback((next: AuthMode) => {
    setMode(next);
    setError('');
    setIsSubmitting(false);
  }, []);

  // Ao abrir: reseta estado, trava scroll, foca o primeiro campo e guarda o foco anterior.
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError('');
    setIsSubmitting(false);
    setShowPassword(false);
    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => firstFieldRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      if (returnFocusRef.current instanceof HTMLElement) returnFocusRef.current.focus();
    };
  }, [open, initialMode]);

  // Esc fecha; Tab fica preso dentro do modal (focus trap simples).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const active = MODES.find((m) => m.id === mode) ?? MODES[0];

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const result = await signIn('credentials', {
        email: email.toLowerCase().trim(),
        password,
        redirect: false,
      });
      if (result?.error) {
        setError('Email ou senha incorretos. Verifique seus dados.');
      } else {
        onClose();
        router.push('/dashboard');
        router.refresh();
      }
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    if (!name || !email || !password) {
      setError('Por favor, preencha todos os campos.');
      setIsSubmitting(false);
      return;
    }
    if (password.length < 8) {
      setError('A senha deve ter pelo menos 8 caracteres.');
      setIsSubmitting(false);
      return;
    }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.toLowerCase().trim(),
          password,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || 'Erro ao criar conta. Verifique seus dados.');
        setIsSubmitting(false);
        return;
      }
      const loginResult = await signIn('credentials', {
        email: email.toLowerCase().trim(),
        password,
        redirect: false,
      });
      onClose();
      if (loginResult?.error) {
        router.push('/auth/login?registered=true');
      } else {
        router.push('/dashboard/onboarding?registered=true');
      }
      router.refresh();
    } catch {
      setError('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'ed-input pl-11 pr-12';
  const iconClass = 'pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9db09a] transition-colors focus-within:text-[#b8e62e]';

  return (
    <div
      className="ed-fade-in fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="ed-modal-in ed-card relative z-10 flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden p-6 sm:max-h-none sm:rounded-3xl sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(184,230,46,0.14)] bg-[rgba(7,11,8,0.7)] text-[#9db09a] transition hover:border-[rgba(184,230,46,0.35)] hover:text-white"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a]">
            <Zap size={17} aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Ed<span className="text-[#b8e62e]">Rush</span>
          </span>
          <span className="ml-auto hidden items-center gap-1 text-xs font-semibold text-[#9db09a] sm:inline-flex">
            <Sparkles size={13} aria-hidden="true" /> Grátis para sempre
          </span>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Entrar ou criar conta"
          className="mb-6 grid grid-cols-2 gap-1 rounded-2xl border border-[rgba(184,230,46,0.14)] bg-[rgba(7,11,8,0.7)] p-1"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              id={`auth-tab-${m.id}`}
              aria-selected={mode === m.id}
              aria-controls={`auth-panel-${m.id}`}
              tabIndex={mode === m.id ? 0 : -1}
              onClick={() => switchMode(m.id)}
              className={`rounded-xl py-2.5 text-sm font-bold transition ${
                mode === m.id
                  ? 'bg-[linear-gradient(135deg,#b8e62e,#4ade80)] text-[#10160a] shadow-[0_8px_24px_-8px_rgba(184,230,46,0.6)]'
                  : 'text-[#9db09a] hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`auth-panel-${mode}`}
          aria-labelledby={`auth-tab-${mode}`}
          className="min-h-0 overflow-y-auto"
        >
          <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-white">
            {active.heading}
          </h2>
          <p className="mt-1 text-sm text-[#9db09a]">{active.sub}</p>

          {error && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-[rgba(255,107,74,0.35)] bg-[rgba(255,107,74,0.1)] p-3.5 text-sm text-[#ffb59f]">
              <span aria-hidden="true" className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#ff6b4a]" />
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
              <div className="space-y-2">
                <label htmlFor="modal-email" className="ed-label">Email</label>
                <div className="relative">
                  <Mail className={iconClass} aria-hidden="true" />
                  <input
                    ref={firstFieldRef}
                    id="modal-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="modal-password" className="ed-label">Senha</label>
                  <Link href="/auth/login" onClick={onClose} className="text-xs font-semibold text-[#9db09a] transition hover:text-[#b8e62e]">
                    Esqueci a senha
                  </Link>
                </div>
                <div className="relative">
                  <Lock className={iconClass} aria-hidden="true" />
                  <input
                    id="modal-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9db09a] transition hover:text-[#b8e62e]"
                  >
                    {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={isSubmitting} className="ed-btn-primary ed-shine w-full">
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Entrando...
                  </>
                ) : (
                  <>
                    Entrar na conta <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="text-center text-sm text-[#9db09a]">
                Não tem conta?{' '}
                <button type="button" onClick={() => switchMode('signup')} className="font-bold text-[#b8e62e] transition hover:text-white">
                  Criar conta grátis
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="mt-6 space-y-4" noValidate>
              <div className="space-y-2">
                <label htmlFor="modal-name" className="ed-label">Nome completo</label>
                <div className="relative">
                  <User className={iconClass} aria-hidden="true" />
                  <input
                    ref={firstFieldRef}
                    id="modal-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="modal-signup-email" className="ed-label">Email</label>
                <div className="relative">
                  <Mail className={iconClass} aria-hidden="true" />
                  <input
                    id="modal-signup-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="modal-signup-password" className="ed-label">Senha</label>
                <div className="relative">
                  <Lock className={iconClass} aria-hidden="true" />
                  <input
                    id="modal-signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9db09a] transition hover:text-[#b8e62e]"
                  >
                    {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-[#9db09a]" aria-live="polite">
                  <CheckCircle2 size={13} className={password.length >= 8 ? 'text-[#b8e62e]' : ''} aria-hidden="true" />
                  {password.length >= 8 ? 'Senha forte o suficiente.' : `${password.length}/8 caracteres — mínimo 8.`}
                </p>
              </div>

              <button type="submit" disabled={isSubmitting} className="ed-btn-primary ed-shine w-full">
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Criando conta...
                  </>
                ) : (
                  <>
                    Criar conta grátis <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="text-center text-sm text-[#9db09a]">
                Já tem uma conta?{' '}
                <button type="button" onClick={() => switchMode('login')} className="font-bold text-[#b8e62e] transition hover:text-white">
                  Fazer login
                </button>
              </p>
            </form>
          )}

          <nav aria-label="Documentos legais" className="mt-6 flex justify-center gap-4 text-xs text-[#9db09a]">
            <Link href="/privacidade" onClick={onClose} className="transition hover:text-white">Privacidade</Link>
            <Link href="/termos" onClick={onClose} className="transition hover:text-white">Termos de Serviço</Link>
          </nav>
        </div>
      </div>
    </div>
  );
}

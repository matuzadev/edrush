'use client';

export const dynamic = 'force-dynamic';

import { useState, FormEvent, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Suspense } from 'react';
import {
  ArrowRight,
  BarChart2,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Zap,
} from 'lucide-react';

const PERKS = [
  { icon: BookOpen, title: 'Active Recall Automático', desc: 'Revisão inteligente com ciclo 1-7-30 dias' },
  { icon: BarChart2, title: 'Analytics por matéria', desc: 'Acompanhe acertos e evolução em tempo real' },
  { icon: Zap, title: 'XP, níveis e medalhas', desc: 'Gamificação que mantém você estudando todo dia' },
];

function StudyIllustration() {
  return (
    <svg
      viewBox="0 0 420 300"
      role="img"
      aria-label="Ilustração de estudante revisando questões no EdRush"
      className="ed-float w-full max-w-sm opacity-90"
    >
      <defs>
        <linearGradient id="ed-ill-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b8e62e" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>
      </defs>
      <rect x="30" y="30" width="360" height="240" rx="24" fill="rgba(184,230,46,0.05)" stroke="rgba(184,230,46,0.25)" strokeWidth="1.5" />
      <rect x="52" y="52" width="316" height="196" rx="16" fill="#0e1510" stroke="rgba(184,230,46,0.2)" />
      <rect x="72" y="72" width="180" height="14" rx="7" fill="rgba(184,230,46,0.35)" />
      <rect x="72" y="100" width="120" height="10" rx="5" fill="rgba(157,176,154,0.35)" />
      <rect x="72" y="122" width="140" height="10" rx="5" fill="rgba(157,176,154,0.25)" />
      <rect x="72" y="152" width="316" height="0" fill="none" />
      <g>
        <rect x="72" y="152" width="140" height="34" rx="10" fill="rgba(184,230,46,0.12)" stroke="rgba(184,230,46,0.4)" />
        <circle cx="92" cy="169" r="9" fill="url(#ed-ill-g)" />
        <path d="M88.5 169.5 91.5 172.5 96 166.5" stroke="#10160a" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="72" y="196" width="140" height="34" rx="10" fill="rgba(255,107,74,0.08)" stroke="rgba(255,107,74,0.3)" />
        <circle cx="92" cy="213" r="9" fill="none" stroke="#ff6b4a" strokeWidth="1.5" />
        <path d="M88.5 209.5 95.5 216.5 M95.5 209.5 88.5 216.5" stroke="#ff6b4a" strokeWidth="2" strokeLinecap="round" />
      </g>
      <circle cx="330" cy="90" r="26" fill="url(#ed-ill-g)" opacity="0.9" />
      <path d="M330 78v12l8 6" stroke="#10160a" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="300" y="230" width="88" height="26" rx="13" fill="rgba(232,196,104,0.12)" stroke="rgba(232,196,104,0.4)" />
      <text x="344" y="247" textAnchor="middle" fontSize="11" fontWeight="700" fill="#e8c468">+120 XP</text>
    </svg>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams() ?? new URLSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';
  const justRegistered = searchParams.get('registered') === 'true';
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [presenceStatus, setPresenceStatus] = useState<'loading' | 'live' | 'error'>('loading');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    let intervalId: number;

    const loadPresence = async () => {
      try {
        const response = await fetch('/api/presence', { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data: unknown = await response.json();
        if (
          typeof data !== 'object' ||
          data === null ||
          !('count' in data) ||
          typeof data.count !== 'number' ||
          !Number.isSafeInteger(data.count) ||
          data.count < 0
        ) {
          throw new Error('Resposta inválida ao consultar presença.');
        }

        if (active) {
          setOnlineCount(data.count);
          setPresenceStatus('live');
        }
      } catch (error) {
        if (active) {
          console.error('Não foi possível carregar a contagem de estudantes online:', error);
          setOnlineCount(null);
          setPresenceStatus('error');
        }
      }
    };

    void loadPresence();
    intervalId = window.setInterval(loadPresence, 30 * 1000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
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
        router.push(redirect);
        router.refresh();
      }
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (field: string) =>
    `ed-input pl-11 pr-12 ${focusedField === field ? 'border-[rgba(184,230,46,0.55)]' : ''}`;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070b08] text-[#f2f5ef]">
      {/* Fundo: grade + glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `linear-gradient(#b8e62e 1px, transparent 1px), linear-gradient(90deg, #b8e62e 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #b8e62e, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 right-0 h-[380px] w-[520px] rounded-full opacity-10 blur-3xl"
        style={{ background: 'radial-gradient(circle, #e8c468, transparent 70%)' }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-center px-5 py-10 sm:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">

          {/* ── Lado esquerdo: marca + perks + presença ── */}
          <div className="hidden flex-col gap-10 lg:flex">
            <Link href="/" className="group inline-flex w-fit items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a] shadow-[0_10px_28px_-8px_rgba(184,230,46,0.7)] transition-transform group-hover:scale-105 group-hover:-rotate-6">
                <Zap size={19} aria-hidden="true" />
              </span>
              <span className="font-display text-2xl font-bold tracking-tight text-white">
                Ed<span className="text-[#b8e62e]">Rush</span>
              </span>
            </Link>

            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#b8e62e]">
                Plataforma de concursos
              </p>
              <h2 className="font-display text-4xl font-bold leading-[1.1] text-white xl:text-5xl">
                Continue sua <span className="ed-text-gradient">jornada</span> de estudos
              </h2>
              <p className="mt-4 leading-7 text-[#9db09a]">
                Acesse suas questões, acompanhe seu progresso e continue subindo de nível.
              </p>
            </div>

            <div className="space-y-3">
              {PERKS.map((perk) => {
                const Icon = perk.icon;
                return (
                  <div
                    key={perk.title}
                    className="ed-card ed-card-hover flex items-start gap-4 !rounded-2xl p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[rgba(184,230,46,0.3)] bg-[rgba(184,230,46,0.1)] text-[#d4f26a]">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{perk.title}</p>
                      <p className="mt-0.5 text-xs text-[#9db09a]">{perk.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="ed-card flex items-center gap-3 !rounded-2xl p-4">
              <div className="flex shrink-0 -space-x-2" aria-hidden="true">
                {['#b8e62e', '#4ade80', '#e8c468', '#ff6b4a'].map((c, i) => (
                  <span
                    key={i}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#070b08] text-xs font-black text-[#10160a]"
                    style={{ background: c }}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                ))}
              </div>
              <p className="text-sm text-[#9db09a]">
                <span className="font-bold text-white">
                  {onlineCount === null ? '—' : onlineCount.toLocaleString('pt-BR')} estudantes
                </span>{' '}
                ativos na plataforma agora
              </p>
              <span
                className={`ml-auto flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
                  presenceStatus === 'live' ? 'text-[#b8e62e]' : 'text-[#9db09a]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    presenceStatus === 'live' ? 'animate-pulse bg-[#b8e62e]' : 'bg-[#9db09a]'
                  }`}
                />
                {presenceStatus === 'live' ? 'ao vivo' : presenceStatus === 'error' ? 'indisponível' : 'atualizando'}
              </span>
            </div>

            <StudyIllustration />
          </div>

          {/* ── Lado direito: formulário ── */}
          <div className="mx-auto w-full max-w-md lg:max-w-none">
            <div className="mb-8 flex items-center justify-center gap-2.5 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a]">
                <Zap size={17} aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-bold text-white">
                Ed<span className="text-[#b8e62e]">Rush</span>
              </span>
            </div>

            <div className="ed-card ed-rise p-6 sm:p-8">
              <div className="mb-7">
                <h1 className="font-display text-2xl font-bold text-white">Bem-vindo de volta</h1>
                <p className="mt-1 text-sm text-[#9db09a]">Entre na sua conta para continuar</p>
              </div>

              {justRegistered && (
                <div className="mb-5 flex items-center gap-3 rounded-xl border border-[rgba(184,230,46,0.4)] bg-[rgba(184,230,46,0.1)] p-3.5">
                  <CheckCircle2 size={16} className="shrink-0 text-[#b8e62e]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[#d4f26a]">Conta criada! Faça login para continuar.</p>
                </div>
              )}

              {error && (
                <div role="alert" className="mb-5 flex items-center gap-3 rounded-xl border border-[rgba(255,107,74,0.4)] bg-[rgba(255,107,74,0.1)] p-3.5">
                  <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#ff6b4a]" />
                  <p className="text-sm font-medium text-[#ffb59f]">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="login-email" className="ed-label">Email</label>
                  <div className="relative">
                    <Mail
                      size={16}
                      aria-hidden="true"
                      className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                        focusedField === 'email' ? 'text-[#b8e62e]' : 'text-[#9db09a]'
                      }`}
                    />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="seu@email.com"
                      autoComplete="email"
                      className={inputClass('email')}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="ed-label">Senha</label>
                    <Link href="#" className="text-xs font-semibold text-[#9db09a] transition hover:text-[#b8e62e]">
                      Esqueci a senha
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock
                      size={16}
                      aria-hidden="true"
                      className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                        focusedField === 'password' ? 'text-[#b8e62e]' : 'text-[#9db09a]'
                      }`}
                    />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className={inputClass('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      aria-pressed={showPassword}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-[#9db09a] transition hover:text-[#b8e62e]"
                    >
                      {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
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
              </form>

              <p className="mt-6 text-center text-sm text-[#9db09a]">
                Não tem conta?{' '}
                <Link href="/auth/signup" className="font-bold text-[#b8e62e] transition hover:text-white">
                  Criar conta grátis
                </Link>
              </p>
              <nav aria-label="Documentos legais" className="mt-4 flex justify-center gap-4 text-xs text-[#9db09a]">
                <Link href="/privacidade" className="transition hover:text-white">Privacidade</Link>
                <Link href="/termos" className="transition hover:text-white">Termos de Serviço</Link>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#070b08]" />}>
      <LoginForm />
    </Suspense>
  );
}

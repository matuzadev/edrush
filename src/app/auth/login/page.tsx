'use client';

export const dynamic = 'force-dynamic';

import { useState, FormEvent, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Suspense } from 'react';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Loader2,
  Zap, AlertCircle, CheckCircle2, BookOpen, BarChart2
} from 'lucide-react';

const PERKS = [
  { icon: BookOpen,  title: 'Active Recall Automático',   desc: 'Revisão inteligente com ciclo 1-7-30 dias' },
  { icon: BarChart2, title: 'Analytics por matéria',      desc: 'Acompanhe acertos e evolução em tempo real' },
  { icon: Zap,       title: 'XP, níveis e medalhas',      desc: 'Gamificação que mantém você estudando todo dia' },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams() ?? new URLSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';
  const justRegistered = searchParams.get('registered') === 'true';
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [presenceStatus, setPresenceStatus] = useState<'loading' | 'live' | 'error'>('loading');

  const [email, setEmail]               = useState('');
  const [password, setPassword]         = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]               = useState('');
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

  return (
    <div className="min-h-screen bg-[#0d1411] text-[#f3f5f1] overflow-hidden relative">

      {/* Animated background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-1/3 -left-1/4 w-[600px] h-[600px] bg-emerald-500/8 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '9s' }} />
        <div className="absolute -bottom-1/3 -right-1/4 w-[500px] h-[500px] bg-blue-500/7 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '13s' }} />
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">

          {/* ── Left side ─────────────────────────────────────────────────── */}
          <div className="hidden lg:flex flex-col gap-10">
            {/* Logo */}
            <Link href="/" className="inline-flex items-center gap-3 w-fit group">
              <Image src="/imagens/edrush-logo-removebg.png" alt="EdRush logo" width={44} height={44} />
              <span className="text-2xl font-black text-white">
                Ed<span className="text-emerald-400">Rush</span>
              </span>
            </Link>

            {/* Headline */}
            <div>
              <p className="text-emerald-400 text-sm font-bold uppercase tracking-widest mb-3">Plataforma de concursos</p>
              <h2 className="text-4xl font-black text-white leading-tight mb-4">
                Continue sua<br />
                <span className="text-emerald-400">jornada</span> de estudos
              </h2>
              <p className="text-slate-400 leading-relaxed">
                Acesse suas questões, acompanhe seu progresso e continue subindo de nível.
              </p>
            </div>

            {/* Perks */}
            <div className="space-y-4">
              {PERKS.map((perk, i) => {
                const Icon = perk.icon;
                return (
                  <div key={i} className="flex items-start gap-4 p-4 bg-white/[0.03] border border-white/[0.06] rounded-2xl hover:border-emerald-500/20 transition-all">
                    <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Icon size={18} className="text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm">{perk.title}</p>
                      <p className="text-slate-500 text-xs mt-0.5">{perk.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Social proof */}
            <div className="flex items-center gap-3 p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
              <div className="flex -space-x-2 flex-shrink-0">
                {['#10b981','#3b82f6','#f59e0b','#8b5cf6'].map((c, i) => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-[#020617] flex items-center justify-center text-xs font-bold" style={{ backgroundColor: c + '30', borderColor: '#020617' }}>
                    <span style={{ color: c }}>✦</span>
                  </div>
                ))}
              </div>
              <p className="text-sm text-slate-400">
                <span className="text-white font-bold">
                  {onlineCount === null ? '—' : onlineCount.toLocaleString('pt-BR')} estudantes
                </span>{' '}
                ativos na plataforma agora
              </p>
              <span className={`ml-auto flex items-center gap-1 text-xs font-semibold flex-shrink-0 ${
                presenceStatus === 'live' ? 'text-emerald-400' : 'text-slate-500'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  presenceStatus === 'live' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`} />
                {presenceStatus === 'live' ? 'ao vivo' : presenceStatus === 'error' ? 'indisponível' : 'atualizando'}
              </span>
            </div>
          </div>

          {/* ── Right side — form ──────────────────────────────────────────── */}
          <div>
            {/* Mobile logo */}
            <div className="flex items-center justify-center gap-3 mb-8 lg:hidden">
              <Image src="/imagens/edrush-logo-removebg.png" alt="EdRush logo" width={36} height={36} />
              <span className="text-xl font-black text-white">Ed<span className="text-emerald-400">Rush</span></span>
            </div>

            <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/8 rounded-3xl p-8 shadow-2xl">

              {/* Header */}
              <div className="mb-7">
                <h1 className="text-2xl font-black text-white mb-1">Bem-vindo de volta</h1>
                <p className="text-[#87938a] text-sm">Entre na sua conta para continuar</p>
              </div>

              {/* Success message */}
              {justRegistered && (
                <div className="flex items-center gap-3 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl mb-5">
                  <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                  <p className="text-emerald-300 text-sm font-medium">Conta criada! Faça login para continuar.</p>
                </div>
              )}

              {/* Error message */}
              {error && (
                <div className="flex items-center gap-3 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl mb-5">
                  <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
                  <p className="text-red-300 text-sm font-medium">{error}</p>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-[#87938a] uppercase tracking-widest">Email</label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                        focusedField === 'email' ? 'text-emerald-500' : 'text-[#87938a]'
                      }`}
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="seu@email.com"
                      autoComplete="email"
                      className="w-full pl-11 pr-4 py-3.5 bg-white/[0.03] border border-[#dedbd0]/20 rounded-xl text-white text-sm outline-none focus:border-emerald-500/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-emerald-500/20 transition-all duration-200 placeholder:text-[#87938a]"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-[#87938a] uppercase tracking-widest">Senha</label>
                    <Link href="#" className="text-xs text-[#87938a] hover:text-emerald-500 transition-colors">
                      Esqueci a senha
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock
                      size={16}
                      className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                        focusedField === 'password' ? 'text-emerald-500' : 'text-[#87938a]'
                      }`}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="w-full pl-11 pr-12 py-3.5 bg-white/[0.03] border border-[#dedbd0]/20 rounded-xl text-white text-sm outline-none focus:border-emerald-500/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-emerald-500/20 transition-all duration-200 placeholder:text-[#87938a]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#87938a] hover:text-emerald-500 transition-colors p-1"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2.5 py-4 mt-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-[#06251b] font-black text-sm uppercase tracking-wide rounded-2xl transition-all hover:scale-[1.01] hover:shadow-[0_8px_32px_rgba(16,185,129,0.4)]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    <>
                      Entrar na conta
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-slate-900/60 px-3 text-[#87938a]">ou continue com</span>
                </div>
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={() => signIn('google', { callbackUrl: redirect })}
                className="w-full flex items-center justify-center gap-3 py-3.5 bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 rounded-xl text-white text-sm font-semibold transition-all duration-200 group"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                <span className="group-hover:text-emerald-400 transition-colors">Google</span>
              </button>

              {/* Footer */}
              <p className="text-center text-[#87938a] text-sm mt-6">
                Não tem conta?{' '}
                <Link href="/auth/signup" className="text-emerald-500 hover:text-emerald-400 font-bold transition-colors">
                  Criar conta grátis
                </Link>
              </p>
              <nav aria-label="Documentos legais" className="mt-4 flex justify-center gap-4 text-xs text-[#87938a]">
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
    <Suspense fallback={<div className="min-h-screen bg-[#020617]" />}>
      <LoginForm />
    </Suspense>
  );
}

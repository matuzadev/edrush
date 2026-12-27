'use client';

export const dynamic = 'force-dynamic';

import { useState, FormEvent } from 'react';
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
  User,
  Zap,
} from 'lucide-react';

const PERKS = [
  { icon: BookOpen, title: 'Active Recall Automático', desc: 'Revisão inteligente com ciclo 1-7-30 dias' },
  { icon: BarChart2, title: 'Analytics por matéria', desc: 'Acompanhe acertos e evolução em tempo real' },
  { icon: Zap, title: 'XP, níveis e medalhas', desc: 'Gamificação que mantém você estudando todo dia' },
];

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams() ?? new URLSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard/onboarding';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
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

      if (loginResult?.error) {
        router.push('/auth/login?registered=true');
      } else {
        router.push(`${redirect}?registered=true`);
      }
      router.refresh();
    } catch {
      setError('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (field: string) =>
    `ed-input pl-11 pr-12 ${focusedField === field ? 'border-[rgba(184,230,46,0.55)]' : ''}`;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#070b08] p-4 text-[#f2f5ef] sm:p-6">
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
        className="pointer-events-none absolute -bottom-32 right-0 h-[380px] w-[520px] rounded-full opacity-10 blur-3xl"
        style={{ background: 'radial-gradient(circle, #e8c468, transparent 70%)' }}
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="ed-rise mb-8 text-center">
          <Link href="/" className="group mb-6 inline-block">
            <span className="flex items-center justify-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a] shadow-[0_10px_28px_-8px_rgba(184,230,46,0.7)] transition-transform group-hover:scale-105 group-hover:-rotate-6">
                <Zap size={19} aria-hidden="true" />
              </span>
              <span className="font-display text-2xl font-bold tracking-tight text-white">
                Ed<span className="text-[#b8e62e]">Rush</span>
              </span>
            </span>
          </Link>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Crie sua conta
          </h1>
          <p className="mt-2 text-sm text-[#9db09a]">Comece sua preparação hoje mesmo — grátis, sem cartão.</p>
        </div>

        {error && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-[rgba(255,107,74,0.4)] bg-[rgba(255,107,74,0.1)] p-4">
            <span aria-hidden="true" className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#ff6b4a]" />
            <p className="text-sm text-[#ffb59f]">{error}</p>
          </div>
        )}

        <div className="ed-card ed-rise p-6 sm:p-8" style={{ animationDelay: '80ms' }}>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="signup-name" className="ed-label">Nome completo</label>
              <div className="relative">
                <User
                  size={16}
                  aria-hidden="true"
                  className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                    focusedField === 'name' ? 'text-[#b8e62e]' : 'text-[#9db09a]'
                  }`}
                />
                <input
                  id="signup-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField(null)}
                  className={inputClass('name')}
                  placeholder="Seu nome"
                  required
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-email" className="ed-label">Email</label>
              <div className="relative">
                <Mail
                  size={16}
                  aria-hidden="true"
                  className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                    focusedField === 'email' ? 'text-[#b8e62e]' : 'text-[#9db09a]'
                  }`}
                />
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  className={inputClass('email')}
                  placeholder="seu@email.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-password" className="ed-label">Senha</label>
              <div className="relative">
                <Lock
                  size={16}
                  aria-hidden="true"
                  className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                    focusedField === 'password' ? 'text-[#b8e62e]' : 'text-[#9db09a]'
                  }`}
                />
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  className={inputClass('password')}
                  placeholder="Mínimo 8 caracteres"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#9db09a] transition hover:text-[#b8e62e]"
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
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <>
                  Criar conta grátis <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PERKS.map((perk) => {
            const Icon = perk.icon;
            return (
              <div
                key={perk.title}
                className="ed-card ed-card-hover flex items-center gap-3 !rounded-2xl p-3.5 sm:flex-col sm:items-start sm:gap-2.5 sm:p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[rgba(184,230,46,0.3)] bg-[rgba(184,230,46,0.1)] text-[#d4f26a]">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">{perk.title}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-[#9db09a]">{perk.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-[#9db09a]">
          Já tem uma conta?{' '}
          <Link href="/auth/login" className="font-bold text-[#b8e62e] transition hover:text-white">
            Faça login
          </Link>
        </p>
        <nav aria-label="Documentos legais" className="mt-4 flex justify-center gap-4 text-xs text-[#9db09a]">
          <Link href="/privacidade" className="transition hover:text-white">Privacidade</Link>
          <Link href="/termos" className="transition hover:text-white">Termos de Serviço</Link>
        </nav>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070b08]">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[rgba(184,230,46,0.25)] border-t-[#b8e62e]" />
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}

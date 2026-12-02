'use client';

export const dynamic = 'force-dynamic';

import { useState, FormEvent, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Suspense } from 'react';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Loader2,
  Zap, AlertCircle, User, BookOpen, BarChart2, Target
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
  const formRef = useRef<HTMLDivElement>(null);

  // Animação de entrada
  useEffect(() => {
    if (!formRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('signup-animate-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    const elements = formRef.current.querySelectorAll('.signup-animate');
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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

  return (
    <div className="min-h-screen bg-[#0A0F0D] flex flex-col items-center justify-center p-4 relative overflow-hidden" ref={formRef}>
      {/* Background grid sutil */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#4A7C3A 1px, transparent 1px), linear-gradient(90deg, #4A7C3A 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      {/* Glow decorativo superior */}
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #4A7C3A, transparent 70%)' }}
      />

      {/* Glow decorativo inferior */}
      <div
        className="absolute -bottom-32 right-0 w-[400px] h-[300px] rounded-full blur-3xl opacity-10 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #C9A961, transparent 70%)' }}
      />

      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-8 signup-animate opacity-0 translate-y-4 transition-all duration-600 ease-out">
          <Link href="/" className="inline-block mb-6 hover:opacity-80 transition-opacity group">
            <div className="flex items-center justify-center gap-2.5">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, rgba(74,124,58,0.3), rgba(45,80,22,0.2))',
                  border: '1px solid rgba(143,176,120,0.3)'
                }}
              >
                <Zap className="w-5 h-5 text-[#8FB078]" />
              </div>
              <span
                className="text-2xl font-black tracking-tight"
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  background: 'linear-gradient(135deg, #FFFFFF 0%, #8FB078 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}
              >
                EdRush
              </span>
            </div>
          </Link>
          <h1
            className="text-3xl sm:text-4xl font-black text-white mb-3"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Crie sua conta
          </h1>
          <p className="text-[#8FB078]/60 text-sm">Comece sua preparação hoje mesmo</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 rounded-xl flex items-start gap-3 signup-animate opacity-0 translate-y-4 transition-all duration-600 ease-out" style={{
            background: 'rgba(184,92,58,0.1)',
            border: '1px solid rgba(184,92,58,0.2)'
          }}>
            <AlertCircle className="w-5 h-5 text-[#B85C3A] shrink-0 mt-0.5" />
            <p className="text-sm text-[#B85C3A]">{error}</p>
          </div>
        )}

        {/* Form Card */}
        <div
          className="rounded-3xl p-8 signup-animate opacity-0 translate-y-4 transition-all duration-600 ease-out"
          style={{
            background: 'linear-gradient(145deg, rgba(17,26,20,0.95), rgba(13,20,16,0.9))',
            border: '1px solid rgba(74,124,58,0.15)',
            boxShadow: '0 20px 60px -12px rgba(0,0,0,0.5)'
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name Field */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8FB078]/60 uppercase tracking-wider block">Nome Completo</label>
              <div
                className="relative group transition-all duration-300"
                style={{
                  boxShadow: focusedField === 'name' ? '0 0 0 2px rgba(74,124,58,0.3)' : 'none'
                }}
              >
                <User className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 transition-colors duration-200 ${focusedField === 'name' ? 'text-[#4A7C3A]' : 'text-[#8FB078]/30'}`} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField(null)}
                  className="w-full rounded-xl py-3 pl-11 pr-4 text-white placeholder-[#8FB078]/30 focus:outline-none transition-all duration-200"
                  style={{
                    background: 'rgba(10,15,13,0.8)',
                    border: `1px solid ${focusedField === 'name' ? 'rgba(74,124,58,0.5)' : 'rgba(74,124,58,0.12)'}`
                  }}
                  placeholder="Seu nome"
                  required
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8FB078]/60 uppercase tracking-wider block">Email</label>
              <div
                className="relative group transition-all duration-300"
                style={{
                  boxShadow: focusedField === 'email' ? '0 0 0 2px rgba(74,124,58,0.3)' : 'none'
                }}
              >
                <Mail className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 transition-colors duration-200 ${focusedField === 'email' ? 'text-[#4A7C3A]' : 'text-[#8FB078]/30'}`} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  className="w-full rounded-xl py-3 pl-11 pr-4 text-white placeholder-[#8FB078]/30 focus:outline-none transition-all duration-200"
                  style={{
                    background: 'rgba(10,15,13,0.8)',
                    border: `1px solid ${focusedField === 'email' ? 'rgba(74,124,58,0.5)' : 'rgba(74,124,58,0.12)'}`
                  }}
                  placeholder="seu@email.com"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8FB078]/60 uppercase tracking-wider block">Senha</label>
              <div
                className="relative group transition-all duration-300"
                style={{
                  boxShadow: focusedField === 'password' ? '0 0 0 2px rgba(74,124,58,0.3)' : 'none'
                }}
              >
                <Lock className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 transition-colors duration-200 ${focusedField === 'password' ? 'text-[#4A7C3A]' : 'text-[#8FB078]/30'}`} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  className="w-full rounded-xl py-3 pl-11 pr-12 text-white placeholder-[#8FB078]/30 focus:outline-none transition-all duration-200"
                  style={{
                    background: 'rgba(10,15,13,0.8)',
                    border: `1px solid ${focusedField === 'password' ? 'rgba(74,124,58,0.5)' : 'rgba(74,124,58,0.12)'}`
                  }}
                  placeholder="Mínimo 8 caracteres"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8FB078]/30 hover:text-[#8FB078] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all duration-300 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              style={{
                background: isSubmitting ? 'rgba(45,80,22,0.3)' : 'linear-gradient(135deg, #2D5016, #4A7C3A)',
                color: '#E8E8E8',
                boxShadow: isSubmitting ? 'none' : '0 4px 20px -4px rgba(74,124,58,0.4)'
              }}
            >
              {isSubmitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Criar Conta <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Divider */}
        <div className="relative my-6 signup-animate opacity-0 translate-y-4 transition-all duration-600 ease-out" style={{ transitionDelay: '100ms' }}>
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#2D5016]/20" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-[#0A0F0D] px-4 text-[#8FB078]/40 font-medium tracking-wider">ou continue com</span>
          </div>
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={() => signIn('google', { callbackUrl: redirect })}
          className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl text-white text-sm font-semibold transition-all duration-300 group signup-animate opacity-0 translate-y-4"
          style={{
            background: 'rgba(17,26,20,0.6)',
            border: '1px solid rgba(74,124,58,0.12)',
            transitionDelay: '150ms'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'rgba(74,124,58,0.3)';
            e.currentTarget.style.background = 'rgba(17,26,20,0.9)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(74,124,58,0.12)';
            e.currentTarget.style.background = 'rgba(17,26,20,0.6)';
          }}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span className="text-[#8FB078]/80 group-hover:text-white transition-colors">Google</span>
        </button>

        {/* Perks */}
        <div className="mt-8 grid grid-cols-1 gap-3 signup-animate opacity-0 translate-y-4 transition-all duration-600 ease-out" style={{ transitionDelay: '200ms' }}>
          {PERKS.map((perk, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl" style={{
              background: 'rgba(17,26,20,0.5)',
              border: '1px solid rgba(74,124,58,0.08)'
            }}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{
                background: 'rgba(45,80,22,0.2)',
                border: '1px solid rgba(74,124,58,0.15)'
              }}>
                <perk.icon className="w-4 h-4 text-[#4A7C3A]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">{perk.title}</p>
                <p className="text-[10px] text-[#8FB078]/50 truncate">{perk.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Links */}
        <p className="text-center text-[#8FB078]/50 mt-8 text-sm signup-animate opacity-0 translate-y-4 transition-all duration-600 ease-out" style={{ transitionDelay: '250ms' }}>
          Já tem uma conta?{' '}
          <Link href="/auth/login" className="text-[#4A7C3A] hover:text-[#8FB078] font-bold transition-colors">
            Faça login
          </Link>
        </p>
      </div>

      {/* Estilos para animação */}
      <style>{`
        .signup-animate-visible {
          opacity: 1 !important;
          transform: translateY(0) !important;
        }
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0A0F0D] flex items-center justify-center">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-[#2D5016]/30 border-t-[#4A7C3A] rounded-full animate-spin" />
        </div>
      </div>
    }>
      <SignupForm />
    </Suspense>
  );
}
'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { UnifiedNavbar } from '@/components/UnifiedNavbar';
import { CheckCircle, Lock, PlayCircle, BookOpen, Target, Zap, TrendingUp, Clock, Award } from 'lucide-react';
import subjectsData from '@/data/subjects.json';

interface CourseChapter {
  id: string | number;
  title: string;
  completed: boolean;
}

interface Course {
  title: string;
  chapters: CourseChapter[];
}

const COURSES = Object.keys(subjectsData).reduce<Record<string, Course>>((acc, slug) => {
  const subject = subjectsData as Record<string, { title: string; chapters: { id: string | number; title: string }[] }>;
  acc[slug] = {
    title: subject[slug].title,
    chapters: subject[slug].chapters.map((c) => ({ id: c.id, title: c.title, completed: false }))
  };
  return acc;
}, {});

// Saudação dinâmica baseada no horário
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  if (hour >= 18 && hour < 24) return 'Boa noite';
  return 'Boa madrugada';
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('');
  const [userName, setUserName] = useState('Estudante');
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!session) {
      router.push('/auth/login');
    } else {
      setGreeting(getGreeting());
      // Extrai nome do email ou usa padrão
      const name = session.user?.name || session.user?.email?.split('@')[0] || 'Estudante';
      setUserName(name.charAt(0).toUpperCase() + name.slice(1));
      setLoading(false);
    }
  }, [session, router]);

  // Animação de entrada com IntersectionObserver
  useEffect(() => {
    if (loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fade-in-up-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    const elements = document.querySelectorAll('.animate-on-scroll');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [loading]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0F0D]">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-[#2D5016]/30 border-t-[#4A7C3A] rounded-full animate-spin" />
          <div className="absolute inset-0 w-16 h-16 border-4 border-[#4A7C3A]/20 border-b-[#8FB078] rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
        </div>
      </div>
    );
  }

  const totalSubjects = Object.keys(COURSES).length;

  return (
    <div className="min-h-screen bg-[#0A0F0D] text-[#E8E8E8]">
      {/* Background grid sutil */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#4A7C3A 1px, transparent 1px), linear-gradient(90deg, #4A7C3A 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      <UnifiedNavbar />

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

        {/* Hero Section com Saudação Dinâmica */}
        <div
          ref={heroRef}
          className="mb-12 animate-on-scroll opacity-0 translate-y-6 transition-all duration-700 ease-out"
        >
          <div className="relative overflow-hidden rounded-3xl p-8 sm:p-12" style={{
            background: 'linear-gradient(135deg, rgba(45,80,22,0.15) 0%, rgba(10,15,13,0.95) 50%, rgba(74,124,58,0.08) 100%)',
            border: '1px solid rgba(74,124,58,0.2)'
          }}>
            {/* Glow decorativo */}
            <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
              style={{ background: 'radial-gradient(circle, #4A7C3A, transparent 70%)' }}
            />

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
                  background: 'linear-gradient(135deg, rgba(74,124,58,0.3), rgba(45,80,22,0.2))',
                  border: '1px solid rgba(143,176,120,0.3)'
                }}>
                  <Clock className="w-5 h-5 text-[#8FB078]" />
                </div>
                <span className="text-sm font-medium text-[#8FB078] tracking-wide uppercase">
                  {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight mb-4" style={{
                fontFamily: "'Space Grotesk', sans-serif",
                background: 'linear-gradient(135deg, #FFFFFF 0%, #8FB078 50%, #C9A961 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                {greeting}, {userName}
              </h1>

              <p className="text-lg sm:text-xl text-[#8FB078]/80 font-light max-w-2xl">
                Este é seu painel personalizado · <span className="text-[#C9A961] font-semibold">{totalSubjects} matérias</span> selecionadas
              </p>

              {/* Stats rápidos inline */}
              <div className="flex flex-wrap gap-6 mt-8 pt-8 border-t border-[#2D5016]/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#2D5016]/30 flex items-center justify-center">
                    <Target className="w-4 h-4 text-[#8FB078]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8FB078]/60 uppercase tracking-wider">Em andamento</p>
                    <p className="text-lg font-bold text-white">{totalSubjects}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#2D5016]/30 flex items-center justify-center">
                    <Award className="w-4 h-4 text-[#C9A961]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#C9A961]/60 uppercase tracking-wider">Conquistas</p>
                    <p className="text-lg font-bold text-white">12</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#2D5016]/30 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-[#4A7C3A]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#4A7C3A]/60 uppercase tracking-wider">Streak</p>
                    <p className="text-lg font-bold text-white">7 dias</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Grid de Matérias */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(COURSES).map(([slug, course], index) => (
            <div
              key={slug}
              className="animate-on-scroll opacity-0 translate-y-6 transition-all duration-700 ease-out group relative overflow-hidden rounded-2xl"
              style={{
                transitionDelay: `${index * 80}ms`,
                background: 'linear-gradient(145deg, rgba(17,26,20,0.95), rgba(13,20,16,0.9))',
                border: '1px solid rgba(74,124,58,0.15)'
              }}
            >
              {/* Hover glow effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: 'radial-gradient(600px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(74,124,58,0.08), transparent 40%)' }}
              />

              <div className="relative p-6">
                {/* Header do card */}
                <div className="flex items-start justify-between mb-5">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{
                    background: 'linear-gradient(135deg, rgba(45,80,22,0.4), rgba(74,124,58,0.2))',
                    border: '1px solid rgba(143,176,120,0.2)'
                  }}>
                    <BookOpen className="w-6 h-6 text-[#8FB078]" />
                  </div>
                  <span className="text-xs font-bold text-[#2D5016] bg-[#2D5016]/20 px-3 py-1 rounded-full border border-[#2D5016]/30">
                    {course.chapters.length} capítulos
                  </span>
                </div>

                <h2 className="text-xl font-bold text-white mb-4 group-hover:text-[#8FB078] transition-colors duration-300">
                  {course.title}
                </h2>

                {/* Lista de capítulos preview */}
                <div className="space-y-2.5 mb-5">
                  {course.chapters.slice(0, 3).map((chapter, i) => (
                    <div key={chapter.id} className="flex items-center gap-3 text-sm">
                      {chapter.completed ? (
                        <CheckCircle className="w-4 h-4 text-[#4A7C3A] shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#2D5016]/50 shrink-0" />
                      )}
                      <span className={`${chapter.completed ? 'text-[#8FB078]' : 'text-[#8FB078]/40'} truncate`}>
                        {chapter.title}
                      </span>
                    </div>
                  ))}
                  {course.chapters.length > 3 && (
                    <p className="text-xs text-[#8FB078]/30 pl-7">+{course.chapters.length - 3} mais</p>
                  )}
                </div>

                {/* CTA */}
                <Link
                  href={`/dashboard/${slug}`}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-semibold text-sm transition-all duration-300 group/btn"
                  style={{
                    background: 'linear-gradient(135deg, rgba(45,80,22,0.3), rgba(74,124,58,0.15))',
                    border: '1px solid rgba(74,124,58,0.3)',
                    color: '#8FB078'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(74,124,58,0.4), rgba(45,80,22,0.3))';
                    e.currentTarget.style.borderColor = 'rgba(143,176,120,0.5)';
                    e.currentTarget.style.color = '#FFFFFF';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(45,80,22,0.3), rgba(74,124,58,0.15))';
                    e.currentTarget.style.borderColor = 'rgba(74,124,58,0.3)';
                    e.currentTarget.style.color = '#8FB078';
                  }}
                >
                  Continuar estudando
                  <PlayCircle className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </div>

              {/* Barra de progresso inferior */}
              <div className="h-1 bg-[#111A14]">
                <div
                  className="h-full transition-all duration-1000 ease-out"
                  style={{
                    width: `${Math.min(100, (course.chapters.filter(c => c.completed).length / Math.max(course.chapters.length, 1)) * 100)}%`,
                    background: 'linear-gradient(90deg, #2D5016, #4A7C3A, #8FB078)'
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Seção de Atalhos Rápidos */}
        <div className="mt-12 animate-on-scroll opacity-0 translate-y-6 transition-all duration-700 ease-out" style={{ transitionDelay: '400ms' }}>
          <h3 className="text-sm font-bold text-[#8FB078]/60 uppercase tracking-widest mb-4">Acesso rápido</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: Zap, label: 'Simulado', color: '#C9A961' },
              { icon: Target, label: 'Questões', color: '#4A7C3A' },
              { icon: BookOpen, label: 'PDFs', color: '#8FB078' },
              { icon: TrendingUp, label: 'Desempenho', color: '#2D5016' }
            ].map((item, i) => (
              <button
                key={i}
                className="flex flex-col items-center gap-3 p-5 rounded-2xl transition-all duration-300 hover:-translate-y-1"
                style={{
                  background: 'linear-gradient(145deg, rgba(17,26,20,0.8), rgba(13,20,16,0.6))',
                  border: '1px solid rgba(74,124,58,0.1)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `${item.color}40`;
                  e.currentTarget.style.boxShadow = `0 8px 32px -8px ${item.color}20`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(74,124,58,0.1)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{
                  background: `${item.color}15`,
                  border: `1px solid ${item.color}30`
                }}>
                  <item.icon className="w-6 h-6" style={{ color: item.color }} />
                </div>
                <span className="text-sm font-medium text-[#8FB078]/80">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

      </main>

      {/* Estilos para animação */}
      <style>{`
        .animate-fade-in-up-visible {
          opacity: 1 !important;
          transform: translateY(0) !important;
        }
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}
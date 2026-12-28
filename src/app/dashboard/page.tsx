'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { UnifiedNavbar } from '@/components/UnifiedNavbar';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  PlayCircle,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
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
    chapters: subject[slug].chapters.map((c) => ({ id: c.id, title: c.title, completed: false })),
  };
  return acc;
}, {});

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  if (hour >= 18 && hour < 24) return 'Boa noite';
  return 'Boa madrugada';
}

const QUICK_ACCESS = [
  { href: '/dashboard/simulado', icon: Zap, label: 'Simulado', accent: '#e8c468' },
  { href: '/dashboard/study', icon: Target, label: 'Questões', accent: '#b8e62e' },
  { href: '/dashboard/materiais', icon: BookOpen, label: 'Materiais', accent: '#d4f26a' },
  { href: '/dashboard/analytics', icon: TrendingUp, label: 'Desempenho', accent: '#4ade80' },
];

export default function DashboardPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('');
  const [userName, setUserName] = useState('Estudante');

  useEffect(() => {
    if (!session) {
      router.push('/auth/login');
    } else {
      setGreeting(getGreeting());
      const name = session.user?.name || session.user?.email?.split('@')[0] || 'Estudante';
      setUserName(name.charAt(0).toUpperCase() + name.slice(1));
      setLoading(false);
    }
  }, [session, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b08]">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-[rgba(184,230,46,0.2)] border-t-[#b8e62e]" />
      </div>
    );
  }

  const totalSubjects = Object.keys(COURSES).length;

  return (
    <div className="ed-page">
      <UnifiedNavbar />

      <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero */}
        <section className="ed-card ed-rise relative overflow-hidden p-6 sm:p-10" aria-label="Resumo do dia">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, #b8e62e, transparent 70%)' }}
          />
          <div className="relative z-10">
            <p className="ed-kicker flex items-center gap-2">
              <Clock size={14} aria-hidden="true" />
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <h1 className="font-display mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {greeting}, <span className="ed-text-gradient">{userName}</span>
            </h1>
            <p className="mt-3 text-base leading-7 text-[#9db09a] sm:text-lg">
              Seu painel personalizado · <strong className="text-[#e8c468]">{totalSubjects} matérias</strong> selecionadas.
              Bora manter a sequência?
            </p>

            <div className="mt-8 flex flex-wrap gap-6 border-t border-[rgba(184,230,46,0.12)] pt-6">
              {[
                { icon: Target, label: 'Em andamento', value: String(totalSubjects), color: '#b8e62e' },
                { icon: Award, label: 'Conquistas', value: '12', color: '#e8c468' },
                { icon: Flame, label: 'Streak', value: '7 dias', color: '#ff6b4a' },
              ].map((stat) => (
                <div key={stat.label} className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl border"
                    style={{ background: `${stat.color}1a`, borderColor: `${stat.color}40`, color: stat.color }}
                  >
                    <stat.icon size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9db09a]">{stat.label}</p>
                    <p className="text-lg font-bold text-white">{stat.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Grid de matérias */}
        <section aria-label="Suas matérias" className="mt-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="ed-section-title">Suas matérias</h2>
            <span className="ed-chip shrink-0">{totalSubjects} matérias</span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(COURSES).map(([slug, course], index) => (
              <article
                key={slug}
                className="ed-card ed-card-hover ed-rise group relative flex flex-col overflow-hidden"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <div className="flex items-start justify-between gap-3 p-6 pb-0">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a] shadow-[0_10px_24px_-8px_rgba(184,230,46,0.6)]">
                    <BookOpen size={22} aria-hidden="true" />
                  </span>
                  <span className="ed-chip shrink-0">{course.chapters.length} capítulos</span>
                </div>

                <h3 className="font-display mt-5 px-6 text-xl font-bold text-white transition group-hover:text-[#d4f26a]">
                  {course.title}
                </h3>

                <div className="mt-4 space-y-2.5 px-6">
                  {course.chapters.slice(0, 3).map((chapter) => (
                    <div key={chapter.id} className="flex items-center gap-3 text-sm">
                      {chapter.completed ? (
                        <CheckCircle2 size={16} className="shrink-0 text-[#b8e62e]" aria-hidden="true" />
                      ) : (
                        <Lock size={16} className="shrink-0 text-[#9db09a]" aria-hidden="true" />
                      )}
                      <span className="truncate text-[#c9d6c2]">{chapter.title}</span>
                    </div>
                  ))}
                  {course.chapters.length > 3 && (
                    <p className="pl-7 text-xs text-[#9db09a]">+{course.chapters.length - 3} mais</p>
                  )}
                </div>

                <div className="mt-auto px-6 pb-6 pt-6">
                  <Link href={`/dashboard/${slug}`} className="ed-btn-primary w-full !py-3 !text-sm">
                    Continuar estudando
                    <PlayCircle size={16} aria-hidden="true" />
                  </Link>
                </div>

                <div className="ed-progress-track !h-1.5 !rounded-none !border-0">
                  <div
                    className="ed-progress-fill !rounded-none"
                    style={{
                      width: `${Math.min(100, (course.chapters.filter((c) => c.completed).length / Math.max(course.chapters.length, 1)) * 100)}%`,
                    }}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Acesso rápido */}
        <section aria-label="Acesso rápido" className="mt-12">
          <h2 className="ed-kicker mb-4">Acesso rápido</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {QUICK_ACCESS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="ed-card ed-card-hover flex flex-col items-center gap-3 !rounded-2xl p-5 text-center"
              >
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-xl border"
                  style={{ background: `${item.accent}1a`, borderColor: `${item.accent}40`, color: item.accent }}
                >
                  <item.icon size={22} aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-[#f2f5ef]">{item.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { AuthGuard } from '@/components/AuthGuard';
import { UnifiedNavbar } from '@/components/UnifiedNavbar';
import {
  Flame,
  Medal,
  NotebookPen,
  Target,
} from 'lucide-react';

interface DisciplinaStats {
  disciplina: string;
  answered: number;
  correct: number;
  accuracy: number;
}

interface WeekDay {
  day: string;
  date: string;
  answered: number;
  correct: number;
}

interface Achievement {
  id: string;
  label: string;
  description: string;
  unlocked: boolean;
}

interface StatsData {
  totalQuestionsAnswered: number;
  totalQuestionsCorrect: number;
  totalSessions: number;
  accuracy: number;
  streak: number;
  medals: number;
  achievements: Achievement[];
  byDisciplina: DisciplinaStats[];
  weeklyProgress: WeekDay[];
  activityLog: { date: string; completed: boolean; questionsAnswered: number }[];
}

export default function AnalyticsPage() {
  return (
    <AuthGuard>
      <AnalyticsContent />
    </AuthGuard>
  );
}

function AnalyticsContent() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/user/stats')
      .then(r => r.json())
      .then(data => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || loading || !user) {
    return (
      <div className="min-h-screen bg-[#070b08] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-lime-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-[#070b08] flex items-center justify-center text-slate-400">
        Erro ao carregar dados.
      </div>
    );
  }

  const maxWeekly = Math.max(...stats.weeklyProgress.map(d => d.answered), 1);

  return (
    <div className="ed-page">
      <UnifiedNavbar title="Análises" showBack backHref="/dashboard" />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:py-10">
        <div>
          <p className="ed-kicker">Desempenho</p>
          <h1 className="font-display mt-2 text-3xl font-bold text-white sm:text-4xl">
            Suas <span className="ed-text-gradient">análises</span>
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#9db09a]">
            Veja onde você está forte, onde precisa revisar e como sua sequência evolui.
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <KpiCard
            label="Questões respondidas"
            value={stats.totalQuestionsAnswered.toLocaleString('pt-BR')}
            sub={`${stats.totalQuestionsCorrect} acertos`}
            color="lime"
            icon={NotebookPen}
          />
          <KpiCard
            label="Taxa de acerto"
            value={`${stats.accuracy}%`}
            sub={stats.accuracy >= 80 ? 'Excelente!' : stats.accuracy >= 60 ? 'Bom trabalho' : 'Continue praticando'}
            color={stats.accuracy >= 80 ? 'lime' : stats.accuracy >= 60 ? 'amber' : 'red'}
            icon={Target}
          />
          <KpiCard
            label="Sequência atual"
            value={`${stats.streak}d`}
            sub={stats.streak >= 7 ? 'Incrível!' : stats.streak >= 3 ? 'Boa sequência!' : 'Continue hoje'}
            color="coral"
            icon={Flame}
          />
          <KpiCard
            label="Conquistas"
            value={`${stats.medals}`}
            sub={`de ${stats.achievements.length} total`}
            color="gold"
            icon={Medal}
          />
        </div>

        {/* Progresso semanal */}
        <section className="ed-card p-5">
          <h2 className="ed-kicker mb-4">Últimos 7 dias</h2>
          <div className="space-y-3">
            {stats.weeklyProgress.map(d => (
              <div key={d.date} className="flex items-center gap-3">
                <span className="w-8 shrink-0 text-right text-xs font-semibold text-[#9db09a]">{d.day}</span>
                <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-[#131d15]">
                  <div
                    className="absolute inset-y-0 left-0 rounded-lg bg-[linear-gradient(90deg,#b8e62e,#d4f26a)] transition-all duration-700"
                    style={{ width: `${d.answered > 0 ? Math.max(4, (d.answered / maxWeekly) * 100) : 0}%` }}
                  />
                  {d.answered > 0 && (
                    <span className="absolute inset-y-0 left-3 z-10 flex items-center text-xs font-bold text-[#10160a]">
                      {d.answered} questões
                    </span>
                  )}
                </div>
                <span className={`w-14 shrink-0 text-right text-xs font-bold ${d.answered > 0 ? 'text-[#d4f26a]' : 'text-[#9db09a]'}`}>
                  {d.answered > 0 ? `${Math.round((d.correct / d.answered) * 100)}%` : '—'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Por disciplina */}
        {stats.byDisciplina.length > 0 && (
          <section className="ed-card p-5">
            <h2 className="ed-kicker mb-4">Desempenho por disciplina</h2>
            <div className="space-y-4">
              {stats.byDisciplina.map(d => (
                <div key={d.disciplina}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="max-w-[60%] truncate text-sm font-medium capitalize text-[#f2f5ef]">
                      {d.disciplina.replace(/-/g, ' ')}
                    </span>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-xs text-[#9db09a]">{d.correct}/{d.answered}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        d.accuracy >= 80 ? 'bg-[#b8e62e]/15 text-[#d4f26a]' :
                        d.accuracy >= 60 ? 'bg-[#e8c468]/15 text-[#e8c468]' :
                        'bg-[#ff6b4a]/15 text-[#ffb59f]'
                      }`}>
                        {d.accuracy}%
                      </span>
                    </div>
                  </div>
                  <div className="ed-progress-track !h-2">
                    <div
                      className={`ed-progress-fill ${
                        d.accuracy >= 80 ? '' :
                        d.accuracy >= 60 ? '!bg-[#e8c468]' : '!bg-[#ff6b4a]'
                      }`}
                      style={{ width: `${d.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Conquistas */}
        <section className="ed-card p-5">
          <h2 className="ed-kicker mb-4">Conquistas</h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {stats.achievements.map(a => (
              <div
                key={a.id}
                className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${
                  a.unlocked
                    ? 'border-[rgba(184,230,46,0.3)] bg-[rgba(184,230,46,0.08)]'
                    : 'border-[rgba(184,230,46,0.1)] bg-[#131d15]/40 opacity-50'
                }`}
              >
                <span className={`shrink-0 text-xl ${a.unlocked ? '' : 'grayscale'}`} aria-hidden="true">
                  {getAchievementIcon(a.id)}
                </span>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-bold ${a.unlocked ? 'text-white' : 'text-[#9db09a]'}`}>
                    {a.label}
                  </p>
                  <p className="truncate text-xs text-[#9db09a]">{a.description}</p>
                </div>
                {a.unlocked && <span className="ml-auto shrink-0 text-[#d4f26a]" aria-label="Desbloqueada">✓</span>}
              </div>
            ))}
          </div>
        </section>

        {/* Calendário de atividade — últimos 30 dias */}
        <section className="ed-card p-5">
          <h2 className="ed-kicker mb-4">Calendário de atividade (30 dias)</h2>
          <div className="flex flex-wrap gap-1.5">
            {stats.activityLog.map(d => (
              <div
                key={d.date}
                title={`${d.date}: ${d.questionsAnswered} questões`}
                className={`h-6 w-6 cursor-default rounded-md transition-all ${
                  d.questionsAnswered >= 20 ? 'bg-[#d4f26a]' :
                  d.questionsAnswered >= 10 ? 'bg-[#b8e62e]/70' :
                  d.questionsAnswered >= 1  ? 'bg-[#4ade80]/60' :
                  'bg-[#131d15]'
                }`}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-[#9db09a]">
            <span>Menos</span>
            <div className="h-4 w-4 rounded bg-[#131d15]" />
            <div className="h-4 w-4 rounded bg-[#4ade80]/60" />
            <div className="h-4 w-4 rounded bg-[#b8e62e]/70" />
            <div className="h-4 w-4 rounded bg-[#d4f26a]" />
            <span>Mais</span>
          </div>
        </section>

        {/* Sem dados ainda */}
        {stats.totalQuestionsAnswered === 0 && (
          <div className="ed-card py-12 text-center">
            <p className="mb-3 text-4xl" aria-hidden="true">📚</p>
            <p className="font-semibold text-[#f2f5ef]">Nenhuma questão respondida ainda.</p>
            <p className="mt-1 text-sm text-[#9db09a]">Comece a estudar para ver suas análises aqui!</p>
            <Link
              href="/dashboard"
              className="ed-btn-primary mt-4 !px-6 !py-2.5 !text-sm"
            >
              Começar a estudar
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

function KpiCard({ label, value, sub, color, icon: Icon }: {
  label: string;
  value: string;
  sub: string;
  color: string;
  icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>;
}) {
  const clr = {
    lime: 'text-[#d4f26a] bg-[rgba(184,230,46,0.08)] border-[rgba(184,230,46,0.25)]',
    amber: 'text-[#e8c468] bg-[rgba(232,196,104,0.08)] border-[rgba(232,196,104,0.25)]',
    red: 'text-[#ffb59f] bg-[rgba(255,107,74,0.08)] border-[rgba(255,107,74,0.25)]',
    coral: 'text-[#ffb59f] bg-[rgba(255,107,74,0.08)] border-[rgba(255,107,74,0.25)]',
    gold: 'text-[#e8c468] bg-[rgba(232,196,104,0.08)] border-[rgba(232,196,104,0.25)]',
  }[color] ?? 'text-[#9db09a] bg-[#131d15] border-[rgba(184,230,46,0.14)]';

  return (
    <div className={`ed-stat-card !p-4 ${clr}`}>
      <div className="mb-2 flex items-center justify-between">
        <Icon size={20} aria-hidden />
      </div>
      <p className="font-display text-2xl font-bold text-white">{value}</p>
      <p className="mt-0.5 text-xs leading-snug text-[#9db09a]">{sub}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[#9db09a]">{label}</p>
    </div>
  );
}

function getAchievementIcon(id: string): string {
  const map: Record<string, string> = {
    first_question: '✏️',
    ten_questions: '📖',
    hundred_questions: '🏅',
    five_hundred_questions: '🎖️',
    first_session: '🚀',
    ten_sessions: '💪',
    accuracy_70: '🎯',
    accuracy_90: '⭐',
    streak_3: '🔥',
    streak_7: '🏆',
  };
  return map[id] ?? '🏅';
}

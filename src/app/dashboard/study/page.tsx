'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { AuthGuard } from '@/components/AuthGuard';
import { Question, MOCK_QUESTIONS } from '@/lib/questions';
import { QuestionModal } from '@/components/QuestionModal';
import { usUserProfile } from '@/hooks/useProfile';
import { LogOut, ChevronLeft, Trophy, Target, BookOpen, X, Share2 } from 'lucide-react';
import { ShareResultModal } from '@/components/community/ShareResultModal';

export default function StudyPage() {
  return (
    <AuthGuard>
      <StudyPageContent />
    </AuthGuard>
  );
}

function StudyPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams() ?? new URLSearchParams();
  const { user, signOut, isLoading } = useAuth();
  const { profile, addCorrectAnswer, addIncorrectAnswer, completeChapter, saveStudySession } = usUserProfile();

  // Modo bloco rápido (vindo do BlockSetupModal): tem ?disciplina=... + ?quantidade=...
  // Modo legacy: tem só ?subject=... e usa localStorage
  const subject = searchParams.get('subject');
  const disciplina = searchParams.get('disciplina');
  const quantidade = searchParams.get('quantidade');
  const moduloParam = searchParams.get('modulo');
  const dificuldadeParam = searchParams.get('dificuldade');
  const filtroParam = searchParams.get('filtro');
  const isBlockMode = !!(disciplina && quantidade);

  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [blockLoading, setBlockLoading] = useState<boolean>(isBlockMode);
  const [shareOpen, setShareOpen] = useState(false);
  const sessionStartRef = useRef<number>(Date.now());
  const questionStartRef = useRef<number>(Date.now());

  // Reset start time quando muda de questão
  useEffect(() => {
    questionStartRef.current = Date.now();
  }, [currentQuestionIndex, sessionQuestions]);

  useEffect(() => {
    if (!isLoading && !user) router.push('/auth/login');
  }, [user, isLoading, router]);

  // MODO BLOCO RÁPIDO — fetch do banco respeitando filtros do modal
  useEffect(() => {
    if (!isBlockMode) return;
    const ctrl = new AbortController();
    setBlockLoading(true);

    const params = new URLSearchParams({ disciplina: disciplina! });
    if (moduloParam) params.set('capitulo', moduloParam);
    if (dificuldadeParam) {
      // /api/questions aceita um único valor de dificuldade — para múltiplos
      // selecionados deixamos sem filtro e cortamos no client após o fetch.
      const arr = dificuldadeParam.split(',').filter(Boolean);
      if (arr.length === 1) params.set('dificuldade', arr[0]);
    }
    // Pede 3x a quantidade pra ter folga após o filtro client-side
    params.set('limit', String(Math.max(50, parseInt(quantidade!, 10) * 3)));

    // "erradas" e "nao_vistas" são tratados client-side a partir do response
    // (a API /api/questions já desliga o anti-farm pra revisão de erradas).
    if (filtroParam === 'erradas') params.set('includeAnswered', '1');

    fetch(`/api/questions?${params}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.questions)) {
          setSessionQuestions([]);
          return;
        }
        let qs: Question[] = data.questions;

        // Filtro client-side por múltiplas dificuldades (se selecionou 2)
        if (dificuldadeParam) {
          const set = new Set(
            dificuldadeParam.split(',').map((d) => d.trim().toLowerCase()),
          );
          if (set.size > 0 && set.size < 3) {
            const norm = (s: string | undefined): string =>
              (s ?? '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[̀-ͯ]/g, '');
            qs = qs.filter((q) => set.has(norm(q.difficulty as string)));
          }
        }

        // Embaralha e corta na quantidade pedida
        const desired = parseInt(quantidade!, 10) || 20;
        for (let i = qs.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [qs[i], qs[j]] = [qs[j], qs[i]];
        }
        qs = qs.slice(0, desired);
        setSessionQuestions(qs);
        setCurrentQuestionIndex(0);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        console.error('Falha ao carregar bloco rápido:', err);
        setSessionQuestions([]);
      })
      .finally(() => setBlockLoading(false));

    return () => ctrl.abort();
  }, [isBlockMode, disciplina, moduloParam, dificuldadeParam, filtroParam, quantidade]);

  // MODO LEGACY — load questions from LocalStorage
  useEffect(() => {
    if (isBlockMode) return; // pulando no modo bloco
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('local_questions_v1') : null;
      if (raw) {
        setAllQuestions(JSON.parse(raw));
      } else {
        setAllQuestions(MOCK_QUESTIONS);
      }
    } catch (e) {
      console.error('Failed to load local questions for study', e);
      setAllQuestions(MOCK_QUESTIONS);
    }
  }, [isBlockMode]);

  // MODO LEGACY — filtrar questões pela matéria escolhida
  useEffect(() => {
    if (isBlockMode) return;
    const filtered = allQuestions.filter(q => q.subject === subject);
    setSessionQuestions(filtered);
    setCurrentQuestionIndex(0);
  }, [isBlockMode, subject, allQuestions]);

  const handleQuestionSubmit = async (questionId: string, userAnswer: string, isCorrect: boolean, quality: number) => {
    setIsSubmitting(true);
    const tempo_resposta_ms = Date.now() - questionStartRef.current;
    const currentQ = sessionQuestions[currentQuestionIndex];
    try {
      const response = await fetch('/api/questions/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId,
          resposta_dada: userAnswer,
          acertou: isCorrect,
          tempo_resposta_ms,
          disciplina: currentQ?.subject ?? subject ?? null,
          capitulo: currentQ?.chapter != null ? String(currentQ.chapter) : null,
          subject: subject ?? null,
          origem: 'study',
        }),
      });
      if (!response.ok) throw new Error('Falha ao salvar resposta');
    } catch (error) {
      console.error('Falha ao salvar resposta:', error);
      setIsSubmitting(false);
      return;
    }

    if (isCorrect) {
      setCorrectAnswers(prev => prev + 1);
      addCorrectAnswer(questionId);
    } else {
      addIncorrectAnswer();
    }

    setTimeout(async () => {
      if (currentQuestionIndex < sessionQuestions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
      } else {
        completeChapter();
        setIsFinished(true);
        await saveStudySession({
          questionsAnswered: sessionQuestions.length,
          correctAnswers: isCorrect ? correctAnswers + 1 : correctAnswers,
          subject: subject ?? undefined,
        });
      }
      setIsSubmitting(false);
    }, 400);
  };

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b08]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[rgba(184,230,46,0.2)] border-t-[#b8e62e]" />
      </div>
    );
  }

  if (isBlockMode && blockLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b08] px-4">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[rgba(184,230,46,0.2)] border-t-[#b8e62e]" />
          <p className="font-bold text-white">Preparando seu bloco</p>
          <p className="mt-1 text-sm text-[#9db09a]">{disciplina} · {quantidade} questões</p>
        </div>
      </div>
    );
  }

  if (sessionQuestions.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b08] px-4">
        <div className="max-w-md text-center">
          <div className="ed-card mx-auto mb-4 flex h-14 w-14 items-center justify-center !rounded-2xl">
            <BookOpen className="h-7 w-7 text-[#9db09a]" />
          </div>
          <p className="font-display text-lg font-bold text-white">
            Nenhuma questão encontrada
          </p>
          <p className="mt-1 text-sm text-[#9db09a]">
            {isBlockMode
              ? 'Tente reabrir o seletor e ajustar os filtros do bloco.'
              : 'Não há questões cadastradas para esta matéria ainda.'}
          </p>
          <button
            onClick={() => router.back()}
            className="ed-btn-ghost mt-5 !px-5 !py-2.5 !text-sm"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = sessionQuestions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / sessionQuestions.length) * 100;

  return (
    <div className="ed-page">
      {/* Header: barra de progresso */}
      <nav className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-6 sm:px-6">
        <Link
          href="/dashboard/trilha"
          aria-label="Sair da sessão"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(184,230,46,0.14)] text-[#9db09a] transition hover:border-[rgba(184,230,46,0.35)] hover:text-white"
        >
          <X className="h-5 w-5" />
        </Link>
        <div className="ed-progress-track flex-1" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da sessão">
          <div className="ed-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex shrink-0 items-center gap-2 font-bold text-[#d4f26a]">
          <Target className="h-5 w-5" aria-hidden="true" />
          {correctAnswers}
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        {!isFinished ? (
          <div className="space-y-8">
            <div className="mb-4 flex items-center gap-3 text-[#9db09a]">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span className="text-sm font-semibold uppercase tracking-widest">
                {subject} • Questão {currentQuestionIndex + 1} de {sessionQuestions.length}
              </span>
            </div>

            <QuestionModal
              question={currentQuestion}
              onClose={() => {}}
              onSubmit={handleQuestionSubmit}
              isLoading={isSubmitting}
            />
          </div>
        ) : (
          /* Tela de finalização */
          <div className="ed-card ed-rise mx-auto max-w-lg p-8 text-center sm:p-10">
            <div className="relative mx-auto inline-block">
              <div className="absolute inset-0 rounded-full bg-[#b8e62e]/20 blur-3xl" aria-hidden="true" />
              <span className="relative z-10 flex h-20 w-20 items-center justify-center rounded-3xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a] shadow-[0_16px_40px_-10px_rgba(184,230,46,0.6)]">
                <Trophy className="h-10 w-10" aria-hidden="true" />
              </span>
            </div>

            <h2 className="font-display mt-6 text-3xl font-bold text-white sm:text-4xl">Lição concluída!</h2>
            <p className="mt-2 text-[#9db09a]">Você está cada vez mais perto da sua farda.</p>

            <div className="mx-auto mt-8 grid max-w-sm grid-cols-2 gap-4">
              <div className="ed-stat-card !p-5">
                <p className="font-display text-3xl font-bold text-[#d4f26a]">
                  {Math.round((correctAnswers / sessionQuestions.length) * 100)}%
                </p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#9db09a]">Precisão</p>
              </div>
              <div className="ed-stat-card !p-5">
                <p className="font-display text-3xl font-bold text-[#e8c468]">+{sessionQuestions.length * 20}</p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#9db09a]">XP ganho</p>
              </div>
            </div>

            <button
              onClick={() => setShareOpen(true)}
              className="ed-btn-ghost ed-shine mt-8 w-full max-w-sm"
            >
              <Share2 size={16} aria-hidden="true" />
              Compartilhar no Feed
            </button>

            <Link href="/dashboard/trilha" className="ed-btn-primary mt-3 w-full max-w-sm">
              Continuar
            </Link>
          </div>
        )}
      </main>

      {/* Modal: Compartilhar resultado no feed */}
      {isFinished && (
        <ShareResultModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          result={{
            acertos: correctAnswers,
            total: sessionQuestions.length,
            disciplina: disciplina ?? subject ?? undefined,
            capitulo: moduloParam ?? undefined,
            accuracy:
              sessionQuestions.length > 0
                ? Math.round((correctAnswers / sessionQuestions.length) * 100)
                : 0,
            tempoSegundos: Math.round((Date.now() - sessionStartRef.current) / 1000),
          }}
          myAvatarId={(profile as unknown as { avatar_id?: number })?.avatar_id ?? 1}
        />
      )}
    </div>
  );
}
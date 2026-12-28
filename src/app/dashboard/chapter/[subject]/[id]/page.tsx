"use client";

import { useEffect, useState, use, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import subjects from "@/data/subjects.json";
import studyTips from "@/data/study-tips.json";
import { LevelUpModal } from "@/components/LevelUpModal";
import { ShareResultModal } from "@/components/ShareResultModal";
import {
  BookOpen,
  CheckCircle2,
  Dices,
  FileText,
  Flame,
  Globe,
  Layers,
  Scale,
  Signal,
  SignalHigh,
  SignalLow,
  Target,
  Video,
  Zap,
  Dumbbell,
  Lightbulb,
  Star,
  Trophy,
} from "lucide-react";

const SLUG_MAP: Record<string, string> = {
  portugues: "lingua-portuguesa",
};

const MAX_LIVES = 3;

interface StudyMaterial {
  summary: string | null;
  topics: string[];
  strategy: string | null;
  references: { title: string; type: string; author: string }[];
  fullContent: string | null;
}

interface DBQuestion {
  id: string;
  question: string;
  subject: string;
  chapter: string;
  type: string;
  correctAnswer: string;
  explanation?: string;
  hint?: string;
  difficulty: string;
  options?: string[] | null;
  studyMaterial?: StudyMaterial | null;
}

interface StudyTip {
  quickReview: string;
  keyTopics: string[];
  references: { title: string; type: string; author: string }[];
  strategy: string;
}

type Difficulty = "todos" | "fácil" | "médio" | "difícil";
type Phase = "loading" | "lobby" | "fetching" | "playing" | "feedback" | "finished";

const DIFF_OPTIONS: { value: Difficulty; label: string; color: string; bg: string; border: string; icon: typeof Dices }[] = [
  { value: "todos",   label: "Todos",   color: "text-slate-300", bg: "bg-[#131d15]",       border: "border-slate-600",      icon: Dices },
  { value: "fácil",  label: "Fácil",   color: "text-lime-300", bg: "bg-lime-400/10", border: "border-lime-400/40", icon: SignalLow },
  { value: "médio",  label: "Médio",   color: "text-amber-300",  bg: "bg-amber-400/10",  border: "border-amber-400/40",  icon: Signal },
  { value: "difícil",label: "Difícil", color: "text-red-400",     bg: "bg-red-500/10",     border: "border-red-500/40",     icon: SignalHigh },
];

const REF_ICONS: Record<string, typeof BookOpen> = {
  livro: BookOpen,
  lei: Scale,
  apostila: FileText,
  video: Video,
  site: Globe,
};

function playSound(type: "correct" | "wrong") {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (type === "correct") {
      osc.frequency.setValueAtTime(523, ctx.currentTime);
      osc.frequency.setValueAtTime(659, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(784, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    } else {
      osc.frequency.setValueAtTime(280, ctx.currentTime);
      osc.frequency.setValueAtTime(140, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch {}
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function extractLetter(option: string): string {
  const m = option.match(/^([A-E])\)/);
  return m ? m[1] : option;
}

const DIFFICULTY_CONFIG = {
  fácil:   { label: "Fácil",   cls: "bg-lime-400/15 text-lime-300 border-lime-400/30" },
  facil:   { label: "Fácil",   cls: "bg-lime-400/15 text-lime-300 border-lime-400/30" },
  médio:   { label: "Médio",   cls: "bg-amber-400/15  text-amber-300  border-amber-400/30" },
  medio:   { label: "Médio",   cls: "bg-amber-400/15  text-amber-300  border-amber-400/30" },
  difícil: { label: "Difícil", cls: "bg-red-500/15     text-red-400     border-red-500/30" },
  dificil: { label: "Difícil", cls: "bg-red-500/15     text-red-400     border-red-500/30" },
} as Record<string, { label: string; cls: string }>;

const LETTER_LABELS = ["A", "B", "C", "D", "E"];

export default function ChapterPage({
  params,
}: {
  params: Promise<{ subject: string; id: string }>;
}) {
  const { subject, id } = use(params);
  const router = useRouter();

  // Meta
  const [chapterTitle, setChapterTitle] = useState("");
  const [subjectTitle, setSubjectTitle] = useState("");
  const [tip, setTip] = useState<StudyTip | null>(null);
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>("todos");

  // Quiz state
  const [questions, setQuestions] = useState<DBQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [phase, setPhase] = useState<Phase>("loading");
  const [selected, setSelected] = useState<string>("");
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [shakeWrong, setShakeWrong] = useState(false);
  const [showComboFlair, setShowComboFlair] = useState(false);
  const [questionKey, setQuestionKey] = useState(0);
  const [showStudyPanel, setShowStudyPanel] = useState(false);
  const [showShareResult, setShowShareResult] = useState(false);
  const questionStartTime = useRef<number>(Date.now());
  const [levelUpData, setLevelUpData] = useState<{
    level: number;
    levelInfo: { name: string; color: string; bg: string; border: string };
    xpEarned: number;
  } | null>(null);

  // Load metadata (no questions yet)
  useEffect(() => {
    const subj = (subjects as any)[subject];
    if (!subj) { router.replace("/dashboard"); return; }
    const chap = subj.chapters.find((c: any) => String(c.id) === String(id));
    setChapterTitle(chap?.title ?? "");
    setSubjectTitle(subj.title);

    const tipData = (studyTips as any)[subject] ?? (studyTips as any)[SLUG_MAP[subject]] ?? null;
    setTip(tipData);

    setPhase("lobby");
  }, [subject, id, router]);

  // Fetch questions — receives chapTitle as arg so it's stable (no stale closure on chapterTitle)
  const fetchQuestions = useCallback(async (diff: Difficulty, chapTitle: string) => {
    setPhase("fetching");
    const dbSlug = SLUG_MAP[subject] || subject;
    const diffParam = diff !== "todos" ? `&dificuldade=${encodeURIComponent(diff)}` : "";
    // subject + chapterId habilitam o "modo revisão" no backend quando o capítulo
    // já foi completado em alguma sessão anterior (≥80%).
    const reviewParam = `&subject=${encodeURIComponent(subject)}&chapterId=${encodeURIComponent(String(id))}`;

    try {
      let res = await fetch(
        `/api/questions?disciplina=${encodeURIComponent(dbSlug)}&capitulo=${encodeURIComponent(chapTitle)}&limit=20${diffParam}${reviewParam}`
      );
      let data = res.ok ? await res.json() : { questions: [] };

      // Fallback: whole discipline (same difficulty)
      if (!data.questions?.length) {
        res = await fetch(
          `/api/questions?disciplina=${encodeURIComponent(dbSlug)}&limit=60${diffParam}${reviewParam}`
        );
        data = res.ok ? await res.json() : { questions: [] };
      }

      const pool: DBQuestion[] = data.questions ?? [];
      setQuestions(shuffle(pool).slice(0, 20));
    } catch {
      setQuestions([]);
    }

    setPhase("playing");
    questionStartTime.current = Date.now();
  }, [subject, id]);

  const handleStart = () => {
    setCurrent(0); setScore(0); setLives(MAX_LIVES); setCombo(0);
    setMaxCombo(0); setXp(0); setSelected(""); setShowHint(false);
    fetchQuestions(selectedDiff, chapterTitle);
  };

  const q = questions[current];
  const progress = questions.length ? current / questions.length : 0;

  const getOptions = useCallback(() => {
    if (!q) return [];
    const t = q.type;
    if (t === "verdadeiro_falso" || t === "verdadeiro-falso") return ["Verdadeiro", "Falso"];
    return q.options ?? [];
  }, [q]);

  const checkAnswer = useCallback((answer: string): boolean => {
    if (!q) return false;
    const t = q.type;
    if (t === "verdadeiro_falso" || t === "verdadeiro-falso") return answer === q.correctAnswer;
    return extractLetter(answer) === q.correctAnswer;
  }, [q]);

  const handleSelect = (opt: string) => {
    if (phase !== "playing") return;
    setSelected(opt);
  };

  const handleConfirm = useCallback(() => {
    if (!selected || phase !== "playing") return;
    const correct = checkAnswer(selected);
    const elapsedMs = Date.now() - questionStartTime.current;
    setIsCorrect(correct);

    if (correct) {
      const newCombo = combo + 1;
      const earnedXp = 20 + (newCombo >= 3 ? 10 : 0);
      setScore(s => s + 1);
      setCombo(newCombo);
      setMaxCombo(m => Math.max(m, newCombo));
      setXp(x => x + earnedXp);
      if (newCombo >= 3) {
        setShowComboFlair(true);
        setTimeout(() => setShowComboFlair(false), 1200);
      }
      if (soundEnabled) playSound("correct");
    } else {
      setCombo(0);
      setLives(l => Math.max(0, l - 1));
      setShakeWrong(true);
      setTimeout(() => setShakeWrong(false), 500);
      if (soundEnabled) playSound("wrong");
    }

    fetch("/api/questions/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: q.id,
        resposta_dada: selected,
        acertou: correct,
        tempo_resposta_ms: elapsedMs,
        disciplina: q.subject,
        capitulo: q.chapter,
      }),
    }).catch(() => {});

    setPhase("feedback");
  }, [selected, phase, combo, soundEnabled, checkAnswer, q]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phase === "playing" && selected) handleConfirm();
      if (e.key === "Enter" && phase === "feedback") handleNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, selected, handleConfirm]);

  const saveSession = useCallback(async (finalScore: number, total: number) => {
    try {
      const dbDisciplina = SLUG_MAP[subject] || subject;
      const numericChapterId = parseInt(String(id), 10);
      const res = await fetch("/api/study/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionsAnswered: total,
          correctAnswers: finalScore,
          subject,
          // chapterId (slug subject + id de subjects.json) é a chave Duolingo-style
          // que dispara o desbloqueio do próximo capítulo na trilha do dashboard.
          chapterId: Number.isFinite(numericChapterId) ? numericChapterId : undefined,
          // Compat: dispara também o "modo revisão" via user_chapter_progress.
          disciplina: dbDisciplina,
          chapter: chapterTitle,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.leveledUp && data.levelInfo) {
          setLevelUpData({
            level: data.newLevel,
            levelInfo: data.levelInfo,
            xpEarned: data.xpEarned,
          });
          return; // Modal vai chamar setPhase("finished") via onClose
        }
      }
    } catch {
      // fire-and-forget se falhar
    }
  }, [subject, chapterTitle, id]);

  const handleNext = () => {
    if (lives <= 0 && !isCorrect) {
      saveSession(score, current + 1).then(() => setPhase("finished"));
      return;
    }
    if (current + 1 >= questions.length) {
      saveSession(score, questions.length).then(() => setPhase("finished"));
    } else {
      setCurrent(i => i + 1);
      setSelected("");
      setShowHint(false);
      setPhase("playing");
      setQuestionKey(k => k + 1);
      questionStartTime.current = Date.now();
    }
  };

  const accuracy = questions.length ? Math.round((score / questions.length) * 100) : 0;

  // ── Loading ─────────────────────────────────────────────────────────────────
  if (phase === "loading") {
    return (
      <div className="fixed inset-0 bg-[#070b08] flex flex-col items-center justify-center gap-5">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-[#131d15] rounded-full" />
          <div className="absolute inset-0 w-16 h-16 border-4 border-lime-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  // ── Lobby (difficulty + study tips) ─────────────────────────────────────────
  if (phase === "lobby") {
    return (
      <div className="fixed inset-0 bg-[#070b08] flex flex-col overflow-y-auto">
        <style>{`
          @keyframes slideUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
          .anim-up{animation:slideUp 0.25s ease-out forwards;}
        `}</style>

        {/* Header */}
        <div className="shrink-0 flex items-center gap-3 px-4 pt-4 pb-3 border-b border-white/5">
          <button
            onClick={() => router.back()}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-300 hover:bg-[#131d15] transition"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M3.22 3.22a.75.75 0 011.06 0L8 6.94l3.72-3.72a.75.75 0 111.06 1.06L9.06 8l3.72 3.72a.75.75 0 11-1.06 1.06L8 9.06l-3.72 3.72a.75.75 0 01-1.06-1.06L6.94 8 3.22 4.28a.75.75 0 010-1.06z"/>
            </svg>
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-widest truncate">{subjectTitle}</p>
            <p className="text-white font-bold text-sm truncate">{chapterTitle}</p>
          </div>
          <a
            href="/dashboard/materiais"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-lime-200 transition"
            style={{
              background: 'rgba(15,23,42,0.85)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
            title="Material completo da disciplina (PDF)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <polyline points="9 15 12 18 15 15"/>
            </svg>
            <span>PDF da matéria</span>
          </a>
          <a
            href="/dashboard/materiais"
            className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-400 hover:text-lime-200 transition"
            style={{
              background: 'rgba(15,23,42,0.85)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
            title="Material PDF"
            aria-label="Baixar material PDF da disciplina"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <polyline points="9 15 12 18 15 15"/>
            </svg>
          </a>
        </div>

        <div className="flex-1 max-w-xl mx-auto w-full px-4 py-6 flex flex-col gap-6">

          {/* Difficulty selector */}
          <div>
            <h2 className="text-white font-bold text-lg mb-1">Escolha a dificuldade</h2>
            <p className="text-slate-500 text-sm mb-4">Selecione o nível das questões que serão apresentadas.</p>
            <div className="grid grid-cols-2 gap-2.5">
              {DIFF_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setSelectedDiff(opt.value)}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 font-bold text-sm transition-all ${
                    selectedDiff === opt.value
                      ? `${opt.bg} ${opt.border} ${opt.color} scale-[1.02] shadow-lg`
                      : "bg-[#131d15]/60 border-slate-700/60 text-slate-400 hover:border-slate-500"
                  }`}
                >
                  <opt.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <div className="text-left">
                    <p className="font-bold">{opt.label}</p>
                    <p className="text-xs opacity-60 font-normal">
                      {opt.value === "todos" ? "todas as questões" :
                       opt.value === "fácil" ? "conceitos básicos" :
                       opt.value === "médio" ? "nível intermediário" : "questões avançadas"}
                    </p>
                  </div>
                  {selectedDiff === opt.value && (
                    <span className="ml-auto text-base">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Study tips toggle */}
          {tip && (
            <div className="rounded-2xl border border-white/8 overflow-hidden">
              <button
                onClick={() => setShowStudyPanel(s => !s)}
                className="w-full flex items-center justify-between px-4 py-3.5 bg-[#0e1510] hover:bg-[#131d15]/80 transition"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">📖</span>
                  <span className="font-bold text-white text-sm">Material de estudos</span>
                  <span className="text-xs bg-lime-400/15 text-lime-300 border border-lime-400/30 px-2 py-0.5 rounded-full font-semibold">
                    {tip.references.length} refs
                  </span>
                </div>
                <svg
                  className={`w-4 h-4 text-slate-500 transition-transform ${showStudyPanel ? "rotate-180" : ""}`}
                  viewBox="0 0 16 16" fill="currentColor"
                >
                  <path d="M4.22 6.22a.75.75 0 011.06 0L8 8.94l2.72-2.72a.75.75 0 111.06 1.06l-3.25 3.25a.75.75 0 01-1.06 0L4.22 7.28a.75.75 0 010-1.06z"/>
                </svg>
              </button>

              {showStudyPanel && (
                <div className="bg-[#0e1510]/50 border-t border-white/5 px-4 py-4 space-y-5 anim-up">

                  {/* Quick review */}
                  <div className="bg-lime-400/8 border border-lime-400/20 rounded-xl px-4 py-3">
                    <p className="text-xs font-bold text-lime-300 uppercase tracking-widest mb-1.5">Resumo rápido</p>
                    <p className="text-slate-300 text-sm leading-relaxed">{tip.quickReview}</p>
                  </div>

                  {/* Key topics */}
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2.5">Tópicos mais cobrados</p>
                    <div className="flex flex-wrap gap-2">
                      {tip.keyTopics.map((t, i) => (
                        <span
                          key={i}
                          className="text-xs px-3 py-1.5 rounded-full bg-lime-400/10 border border-lime-400/25 text-lime-300 font-medium"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Strategy */}
                  <div className="bg-amber-400/8 border border-amber-400/20 rounded-xl px-4 py-3">
                    <p className="text-xs font-bold text-amber-300 uppercase tracking-widest mb-1.5">Estratégia de estudo</p>
                    <p className="text-slate-300 text-sm leading-relaxed">{tip.strategy}</p>
                  </div>

                  {/* References */}
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2.5">Referências</p>
                    <div className="space-y-2">
                      {tip.references.map((ref, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 bg-[#131d15]/60 border border-slate-700/50 rounded-xl px-3 py-2.5"
                        >
                          <>{(() => { const RefIcon = REF_ICONS[ref.type] ?? FileText; return <RefIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#9db09a]" aria-hidden="true" />; })()}</>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-200 leading-snug">{ref.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{ref.author} · <span className="capitalize">{ref.type}</span></p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Start button */}
          <button
            onClick={handleStart}
            className="w-full py-4 rounded-2xl bg-lime-400 hover:bg-lime-300 active:bg-lime-500 text-[#070b08] font-bold text-base transition active:scale-[0.98] shadow-lg shadow-lime-400/25"
          >
            Começar sessão →
          </button>
        </div>
      </div>
    );
  }

  // ── Fetching ─────────────────────────────────────────────────────────────────
  // NOTE: only check phase === "fetching", never block on !q —
  // empty questions must reach the "no questions" screen below.
  if (phase === "fetching") {
    return (
      <div className="fixed inset-0 bg-[#070b08] flex flex-col items-center justify-center gap-5">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-[#131d15] rounded-full" />
          <div className="absolute inset-0 w-16 h-16 border-4 border-lime-400 border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-slate-500 text-sm tracking-wide">Carregando questões…</p>
      </div>
    );
  }

  // ── No questions ─────────────────────────────────────────────────────────────
  if ((phase === "playing" || phase === "feedback") && !questions.length) {
    return (
      <div className="fixed inset-0 bg-[#070b08] flex flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="w-20 h-20 rounded-full bg-[#131d15] flex items-center justify-center text-4xl">📭</div>
        <div>
          <h2 className="text-xl font-bold text-white mb-2">Nenhuma questão disponível</h2>
          <p className="text-slate-500 text-sm">
            {selectedDiff !== "todos"
              ? `Não há questões de nível "${selectedDiff}" cadastradas para este capítulo. Tente outra dificuldade.`
              : "Este capítulo ainda não tem questões cadastradas."}
          </p>
        </div>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          {selectedDiff !== "todos" && (
            <button
              onClick={() => { setSelectedDiff("todos"); setPhase("lobby"); }}
              className="px-8 py-3 bg-lime-400 hover:bg-lime-300 rounded-2xl font-bold text-[#070b08] transition active:scale-95"
            >
              Tentar com todos os níveis
            </button>
          )}
          <button onClick={() => setPhase("lobby")} className="px-8 py-3 bg-[#131d15] hover:bg-slate-700 rounded-2xl font-bold text-slate-300 transition active:scale-95">
            Voltar
          </button>
        </div>
      </div>
    );
  }

  // ── Finished ─────────────────────────────────────────────────────────────────
  if (phase === "finished") {
    const stars = accuracy >= 80 ? 3 : accuracy >= 50 ? 2 : 1;
    const MedalIcon = stars === 3 ? Trophy : stars === 2 ? Target : Dumbbell;
    const headline = accuracy >= 80 ? "Excelente!" : accuracy >= 50 ? "Bom trabalho!" : "Continue praticando!";

    return (
      <div className="fixed inset-0 bg-[#070b08] flex flex-col items-center justify-center px-5 overflow-y-auto">
        <div className="w-full max-w-sm flex flex-col items-center gap-7 py-10">
          <div className="relative">
            <div className={`absolute inset-0 blur-3xl rounded-full opacity-40 ${stars === 3 ? "bg-amber-300" : stars === 2 ? "bg-lime-400" : "bg-lime-400"}`} />
            <MedalIcon className="relative h-20 w-20 text-[#e8c468]" aria-hidden="true" />
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-bold text-white">{headline}</h1>
            <p className="text-slate-400 mt-1 text-sm">{subjectTitle} — {chapterTitle}</p>
            {selectedDiff !== "todos" && (
              <span className={`inline-block mt-2 text-xs font-bold px-3 py-1 rounded-full border ${
                selectedDiff === "fácil"   ? "bg-lime-400/15 text-lime-300 border-lime-400/30" :
                selectedDiff === "médio"  ? "bg-amber-400/15  text-amber-300  border-amber-400/30" :
                                            "bg-red-500/15     text-red-400     border-red-500/30"
              }`}>
                Nível {selectedDiff}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {[1, 2, 3].map(s => (
              <Star key={s} className={`h-8 w-8 transition-all ${s <= stars ? "fill-[#e8c468] text-[#e8c468] scale-110" : "text-[#9db09a] opacity-30"}`} aria-hidden="true" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 w-full">
            <ResultStat label="Acertos" value={`${score}/${questions.length}`} color="emerald" icon={CheckCircle2} />
            <ResultStat label="Precisão" value={`${accuracy}%`} color={accuracy >= 80 ? "emerald" : accuracy >= 50 ? "yellow" : "red"} icon={Target} />
            <ResultStat label="XP Ganho" value={`+${xp}`} color="blue" icon={Zap} />
            <ResultStat label="Melhor combo" value={`×${maxCombo}`} color="purple" icon={Flame} />
          </div>
          <div className="flex flex-col gap-3 w-full">
            <button
              onClick={handleStart}
              className="w-full py-4 rounded-2xl bg-lime-400 hover:bg-lime-300 text-[#070b08] font-bold text-base transition active:scale-[0.98] shadow-lg shadow-lime-400/25"
            >
              Praticar novamente
            </button>
            <button
              onClick={() => setShowShareResult(true)}
              className="w-full py-4 rounded-2xl font-bold text-base transition active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #4ade80, #4ade80)',
                color: '#ffffff',
                boxShadow: '0 10px 30px -8px rgba(74,222,128,0.40)',
              }}
            >
              📊 Compartilhar com amigo
            </button>
            <button
              onClick={() => setPhase("lobby")}
              className="w-full py-4 rounded-2xl bg-[#131d15] hover:bg-slate-700 text-slate-300 font-bold text-base transition active:scale-[0.98]"
            >
              Mudar dificuldade
            </button>
            <button
              onClick={() => router.back()}
              className="w-full py-3 text-slate-600 hover:text-slate-400 font-semibold text-sm transition"
            >
              Voltar ao capítulo
            </button>
          </div>
        </div>

        <ShareResultModal
          isOpen={showShareResult}
          onClose={() => setShowShareResult(false)}
          result={{
            accuracy,
            total: questions.length,
            correct: score,
            subject: subjectTitle || subject,
          }}
        />
      </div>
    );
  }

  // ── Playing / Feedback ────────────────────────────────────────────────────────
  const options = getOptions();
  const isTrueFalse = q.type === "verdadeiro_falso" || q.type === "verdadeiro-falso";
  const diffCfg = DIFFICULTY_CONFIG[q.difficulty?.toLowerCase()] ?? { label: q.difficulty, cls: "bg-slate-700 text-slate-300 border-slate-600" };

  return (
    <div className={`fixed inset-0 bg-[#070b08] flex flex-col select-none ${shakeWrong ? "animate-shake" : ""}`}>
      <style>{`
        @keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}
        .animate-shake{animation:shake 0.4s ease-in-out;}
        @keyframes slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        .animate-slide-up{animation:slideUp 0.25s ease-out forwards;}
        @keyframes popIn{0%{opacity:0;transform:scale(0.85) translateY(8px)}70%{transform:scale(1.04)}100%{opacity:1;transform:scale(1) translateY(0)}}
        .animate-pop{animation:popIn 0.3s ease-out forwards;}
        @keyframes comboPop{0%{opacity:0;transform:scale(0.5) translateY(20px)}50%{opacity:1;transform:scale(1.3) translateY(-8px)}100%{opacity:0;transform:scale(1) translateY(-24px)}}
        .animate-combo-flair{animation:comboPop 1.1s ease-out forwards;}
        @keyframes xpBump{0%{transform:scale(1)}40%{transform:scale(1.25)}100%{transform:scale(1)}}
      `}</style>

      {/* Header */}
      <div className="shrink-0 flex items-center gap-3 px-4 pt-4 pb-3">
        <button
          onClick={() => setPhase("lobby")}
          className="shrink-0 w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-300 hover:bg-[#131d15] transition"
          aria-label="Fechar"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M3.22 3.22a.75.75 0 011.06 0L8 6.94l3.72-3.72a.75.75 0 111.06 1.06L9.06 8l3.72 3.72a.75.75 0 11-1.06 1.06L8 9.06l-3.72 3.72a.75.75 0 01-1.06-1.06L6.94 8 3.22 4.28a.75.75 0 010-1.06z"/>
          </svg>
        </button>
        <div className="flex-1 relative h-3.5 bg-[#131d15] rounded-full overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-lime-500 to-lime-300 rounded-full transition-all duration-700 ease-out"
            style={{ width: `${Math.max(1, progress * 100)}%` }}
          />
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {Array.from({ length: MAX_LIVES }).map((_, i) => (
            <span key={i} className={`text-base leading-none transition-all ${i < lives ? "opacity-100" : "opacity-20 grayscale"}`}>❤️</span>
          ))}
        </div>
        <button
          onClick={() => setSoundEnabled(s => !s)}
          className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-400 transition"
        >
          {soundEnabled
            ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/></svg>
            : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
          }
        </button>
      </div>

      {/* Question area */}
      <div className="flex-1 overflow-y-auto px-4">
        <div className="max-w-xl mx-auto w-full flex flex-col gap-5 pt-4 pb-4" key={questionKey}>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-widest">
              Questão {current + 1} de {questions.length}
            </span>
            <div className="flex items-center gap-3">
              {combo >= 2 && (
                <span className="text-xs font-bold text-orange-400 bg-orange-500/10 border border-orange-500/25 px-2.5 py-0.5 rounded-full">
                  🔥 ×{combo}
                </span>
              )}
              <span
                key={xp}
                className="text-xs font-bold text-lime-300 bg-lime-400/10 border border-lime-400/25 px-2.5 py-0.5 rounded-full"
                style={{ animation: xp > 0 ? 'xpBump 0.4s ease-out' : undefined }}
              >
                ⚡ {xp} XP
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide border ${diffCfg.cls}`}>
              {diffCfg.label}
            </span>
            {q.chapter && <span className="text-slate-600 text-xs truncate max-w-[180px]">{q.chapter}</span>}
          </div>

          <div className="animate-slide-up">
            <h2 className="text-lg sm:text-xl font-bold text-white leading-relaxed">{q.question}</h2>
          </div>

          {/* Hint */}
          {q.hint && (
            <div>
              <button
                onClick={() => setShowHint(h => !h)}
                className="flex items-center gap-1.5 text-lime-300 hover:text-lime-200 text-sm font-semibold transition"
              >
                <Lightbulb className="h-4 w-4" aria-hidden="true" /> {showHint ? "Ocultar dica" : "Ver dica"}
              </button>
              {showHint && (
                <p className="mt-2 text-yellow-300/80 text-sm bg-amber-400/8 border border-amber-400/20 rounded-xl px-4 py-3 leading-relaxed animate-slide-up">
                  {q.hint}
                </p>
              )}
            </div>
          )}

          {/* Study material shortcut during quiz — question-specific */}
          {phase === "playing" && (q?.studyMaterial || tip) && (
            <button
              onClick={() => setShowStudyPanel(s => !s)}
              className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
              </svg>
              {showStudyPanel ? "Ocultar material" : "Ver material de estudos"}
            </button>
          )}

          {showStudyPanel && phase === "playing" && (
            <div className="relative rounded-2xl border border-white/8 overflow-hidden animate-slide-up">
              {/* top gradient accent line */}
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-lime-400 via-lime-400 to-lime-300" />
              <div className="bg-gradient-to-br from-[#0e1510]/90 to-[#0e1510]/40 p-4 space-y-3">
                {q?.studyMaterial ? (
                  <>
                    {/* Summary */}
                    {q.studyMaterial.summary && (
                      <div className="bg-lime-400/8 border border-lime-400/20 rounded-xl px-3 py-2.5">
                        <p className="text-xs font-bold text-lime-300 uppercase tracking-widest mb-1">Conceito</p>
                        <p className="text-slate-300 text-sm leading-relaxed">{q.studyMaterial.summary}</p>
                      </div>
                    )}

                    {/* Topics chips */}
                    {q.studyMaterial.topics?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {q.studyMaterial.topics.map((t: string, i: number) => (
                          <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-lime-400/10 border border-lime-400/20 text-lime-300 font-medium">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Strategy */}
                    {q.studyMaterial.strategy && (
                      <div className="bg-amber-400/8 border border-amber-400/20 rounded-xl px-3 py-2.5">
                        <p className="text-xs font-bold text-amber-300 uppercase tracking-widest mb-1">Estratégia para a prova</p>
                        <p className="text-slate-300 text-sm leading-relaxed">{q.studyMaterial.strategy}</p>
                      </div>
                    )}

                    {/* Full content expandable */}
                    {q.studyMaterial.fullContent && (
                      <details className="group">
                        <summary className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-300 cursor-pointer transition list-none">
                          <svg className="w-3.5 h-3.5 group-open:rotate-90 transition-transform" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M6.22 3.22a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06L7.28 12.78a.75.75 0 01-1.06-1.06L9.94 8 6.22 4.28a.75.75 0 010-1.06z"/>
                          </svg>
                          Conteúdo completo
                        </summary>
                        <div className="mt-2 text-xs text-slate-400 leading-relaxed whitespace-pre-line pl-1 border-l-2 border-slate-700 pl-3">
                          {q.studyMaterial.fullContent}
                        </div>
                      </details>
                    )}

                    {/* References */}
                    {q.studyMaterial.references?.length > 0 && (
                      <div className="pt-1 border-t border-white/5">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Referências</p>
                        <div className="space-y-1.5">
                          {q.studyMaterial.references.map((ref: { title: string; type: string; author: string }, i: number) => (
                            <div key={i} className="flex items-start gap-2 bg-[#131d15]/50 rounded-lg px-2.5 py-2">
                              <>{(() => { const RefIcon = REF_ICONS[ref.type] ?? FileText; return <RefIcon className="h-4 w-4 shrink-0 text-[#9db09a]" aria-hidden="true" />; })()}</>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-300 leading-snug">{ref.title}</p>
                                <p className="text-xs text-slate-500">{ref.author} · <span className="capitalize">{ref.type}</span></p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : tip ? (
                  /* Fallback to discipline-level tip if no question-specific material */
                  <>
                    <p className="text-xs text-slate-500 italic">Material geral da disciplina</p>
                    <p className="text-slate-300 text-sm leading-relaxed">{tip.quickReview}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tip.keyTopics.map((t: string, i: number) => (
                        <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-lime-400/10 border border-lime-400/20 text-lime-300 font-medium">
                          {t}
                        </span>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          )}

          {/* Options */}
          <div className={`flex flex-col gap-2.5 ${isTrueFalse ? "grid grid-cols-2" : ""}`}>
            {options.map((opt, idx) => {
              const isSelected = selected === opt;
              const isAnswered = phase === "feedback";
              const isThisCorrect = isTrueFalse ? opt === q.correctAnswer : extractLetter(opt) === q.correctAnswer;
              const isThisWrong = isAnswered && isSelected && !isThisCorrect;
              const letter = isTrueFalse ? null : LETTER_LABELS[idx];

              let stateClass = "";
              if (isAnswered) {
                if (isThisCorrect) stateClass = "bg-lime-400/15 border-lime-400 text-lime-100 shadow-[0_0_20px_-4px_rgba(184,230,46,0.35)]";
                else if (isThisWrong) stateClass = "bg-red-500/15 border-red-500 text-red-300";
                else stateClass = "bg-[#131d15]/40 border-slate-700/50 text-slate-600";
              } else if (isSelected) {
                stateClass = "bg-lime-400/15 border-lime-300 text-white shadow-[0_0_20px_-4px_rgba(59,130,246,0.35)] scale-[1.01]";
              } else {
                stateClass = "bg-[#131d15]/80 border-slate-700 text-slate-200 hover:border-slate-500 active:scale-[0.99]";
              }

              return (
                <button
                  key={opt}
                  onClick={() => handleSelect(opt)}
                  disabled={isAnswered}
                  className={`w-full rounded-2xl border-2 text-left font-semibold text-sm sm:text-base transition-all duration-150 animate-pop flex items-center gap-3 ${
                    isTrueFalse ? "py-5 justify-center text-center" : "py-3.5 px-4"
                  } ${stateClass}`}
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  {letter && (
                    <span className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition-colors ${
                      isAnswered ? isThisCorrect ? "bg-lime-400 text-[#070b08]" : isThisWrong ? "bg-red-500 text-white" : "bg-slate-700 text-slate-500"
                        : isSelected ? "bg-lime-400 text-white" : "bg-slate-700 text-slate-400"
                    }`}>
                      {letter}
                    </span>
                  )}
                  <span className="leading-snug">{opt}</span>
                  {isAnswered && isThisCorrect && <span className="ml-auto text-lime-300 text-lg">✓</span>}
                  {isAnswered && isThisWrong && <span className="ml-auto text-red-400 text-lg">✕</span>}
                </button>
              );
            })}
          </div>
          <div className="h-4" />
        </div>
      </div>

      {/* Bottom */}
      <div className="shrink-0 px-4 pb-6 pt-3 max-w-xl mx-auto w-full">
        {phase === "playing" && (
          <button
            onClick={handleConfirm}
            disabled={!selected}
            className={`w-full py-4 rounded-2xl font-bold text-base transition-all duration-150 ${
              selected
                ? "bg-lime-400 hover:bg-lime-300 active:bg-lime-500 text-[#070b08] active:scale-[0.98] shadow-lg shadow-lime-400/20"
                : "bg-[#131d15] text-slate-600 cursor-not-allowed"
            }`}
          >
            Confirmar
          </button>
        )}

        {phase === "feedback" && (
          <div className={`rounded-2xl border-2 p-4 animate-slide-up ${isCorrect ? "bg-emerald-950/70 border-lime-400/50" : "bg-red-950/70 border-red-500/50"}`}>
            <div className="flex items-start gap-3 mb-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${isCorrect ? "bg-lime-400/20" : "bg-red-500/20"}`}>
                {isCorrect ? "✅" : "❌"}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-bold text-base ${isCorrect ? "text-lime-300" : "text-red-400"}`}>
                  {isCorrect ? (combo >= 3 ? `🔥 Combo ×${combo}!` : "Correto!") : "Resposta errada"}
                </p>
                {!isCorrect && (
                  <p className="text-slate-300 text-sm mt-0.5">
                    Resposta: <span className="font-bold text-lime-300">{q.correctAnswer}</span>
                  </p>
                )}
              </div>
              {isCorrect && (
                <span className="text-lime-300 font-bold text-sm bg-lime-400/10 border border-lime-400/25 px-2.5 py-1 rounded-full shrink-0">
                  +{20 + (combo >= 3 ? 10 : 0)} XP
                </span>
              )}
            </div>
            {q.explanation && (
              <p className="text-slate-400 text-sm leading-relaxed mb-3 pl-12">{q.explanation}</p>
            )}
            <button
              onClick={handleNext}
              className={`w-full py-3.5 rounded-xl font-bold text-base transition active:scale-[0.98] ${
                isCorrect ? "bg-lime-400 hover:bg-lime-300 text-[#070b08]" : "bg-red-500 hover:bg-red-400 text-white"
              }`}
            >
              {current + 1 >= questions.length ? "Ver resultado" : "Continuar →"}
            </button>
          </div>
        )}
      </div>

      {showComboFlair && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          <span className="animate-combo-flair text-5xl font-bold text-orange-400 drop-shadow-lg">
            🔥 ×{combo}
          </span>
        </div>
      )}

      {levelUpData && (
        <LevelUpModal
          level={levelUpData.level}
          levelInfo={levelUpData.levelInfo}
          xpEarned={levelUpData.xpEarned}
          onClose={() => {
            setLevelUpData(null);
            setPhase("finished");
          }}
        />
      )}
    </div>
  );
}

function ResultStat({ label, value, color, icon: Icon }: {
  label: string; value: string;
  color: "emerald" | "yellow" | "red" | "blue" | "purple";
  icon: typeof CheckCircle2;
}) {
  const cfg = {
    emerald: "text-lime-300 bg-lime-400/8 border-lime-400/25",
    yellow:  "text-amber-300  bg-amber-400/8  border-amber-400/25",
    red:     "text-red-400     bg-red-500/8     border-red-500/25",
    blue:    "text-lime-300    bg-lime-400/8    border-lime-400/25",
    purple:  "text-purple-400  bg-purple-500/8  border-purple-500/25",
  };
  return (
    <div className={`rounded-2xl border p-4 ${cfg[color]}`}>
      <Icon size={18} aria-hidden="true" className="mb-2" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide opacity-60">{label}</p>
    </div>
  );
}

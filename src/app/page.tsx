'use client';

import { useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import AuthModal, { type AuthMode } from '@/components/AuthModal';

const options = [
  {
    id: 'a',
    text: 'Fazem três meses que comecei a estudar.',
    explanation:
      'O verbo fazer, indicando tempo decorrido, é impessoal e fica no singular: "Faz três meses".',
  },
  {
    id: 'b',
    text: 'Houveram mudanças no edital.',
    explanation:
      'O verbo haver, no sentido de existir, é impessoal e fica no singular: "Houve mudanças".',
  },
  {
    id: 'c',
    text: 'Faltam duas semanas para a prova.',
    explanation:
      'Correto. O verbo faltar concorda com o sujeito "duas semanas".',
  },
];

const features = [
  {
    id: 'questoes',
    label: 'Questões',
    icon: BookOpen,
    title: 'Pratique por disciplina e concurso.',
    description:
      'Responda questões e veja a explicação logo depois. Seu progresso fica organizado para você acompanhar.',
    rows: [
      ['Português — Concordância', '12 questões'],
      ['Direito Administrativo — Atos', '18 questões'],
      ['Raciocínio Lógico — Proposições', '9 questões'],
    ],
  },
  {
    id: 'simulados',
    label: 'Simulados',
    icon: ClipboardCheck,
    title: 'Treine no ritmo da prova.',
    description:
      'Prepare-se com simulados cronometrados e confira o gabarito ao finalizar.',
    rows: [
      ['Tempo', '01:30:00'],
      ['Questões', '40'],
      ['Gabarito', 'Ao finalizar'],
    ],
  },
  {
    id: 'acompanhamento',
    label: 'Acompanhamento',
    icon: BarChart3,
    title: 'Saiba onde concentrar seus estudos.',
    description:
      'Acompanhe seu desempenho por disciplina e descubra o que precisa de mais revisão.',
    rows: [
      ['Português', '72%'],
      ['Direito Constitucional', '58%'],
      ['Informática', '41%'],
    ],
  },
];

const marqueeItems = [
  'Português', 'Direito Constitucional', 'Raciocínio Lógico', 'Informática',
  'Matemática', 'Atualidades', 'Ética', 'Legislação', 'Redação', 'História',
];

const steps = [
  {
    icon: Target,
    title: 'Escolha seu foco',
    description: 'Selecione o concurso e as disciplinas que você quer dominar.',
  },
  {
    icon: Zap,
    title: 'Responda e aprenda',
    description: 'Cada resposta vem com explicação na hora — erro vira aprendizado.',
  },
  {
    icon: Trophy,
    title: 'Suba de nível',
    description: 'Ganhe XP, complete simulados e acompanhe sua evolução por matéria.',
  },
];

function DemoQuestion() {
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const selectedOption = options.find((option) => option.id === selected);
  const isCorrect = selected === 'c';

  function resetQuestion() {
    setSelected(null);
    setChecked(false);
  }

  return (
    <section
      aria-label="Demonstração de questão"
      className="ed-card ed-rise relative overflow-hidden p-5 sm:p-7"
      style={{ animationDelay: '120ms' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #b8e62e, transparent 70%)' }}
      />
      <div className="relative flex items-center justify-between gap-4 border-b border-[rgba(184,230,46,0.12)] pb-4 text-xs sm:text-sm">
        <p className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(184,230,46,0.25)] bg-[rgba(184,230,46,0.08)] px-2.5 py-1 text-[11px] font-bold text-[#d4f26a]">
            <Flame size={12} aria-hidden="true" /> Série de 7 dias
          </span>
          <strong className="text-white">Português</strong>
          <span className="text-[#9db09a]">· Concordância verbal</span>
        </p>
        <span className="shrink-0 text-[#9db09a]">Questão de exemplo</span>
      </div>

      <fieldset className="relative mt-1">
        <legend className="font-display py-4 text-lg font-bold leading-snug text-white sm:text-xl">
          Qual frase apresenta concordância verbal correta?
        </legend>

        <div className="space-y-2.5">
          {options.map((option, index) => {
            const isSelected = selected === option.id;
            const showCorrect = checked && option.id === 'c';
            const showWrong = checked && isSelected && !isCorrect;

            return (
              <label
                key={option.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition-all duration-200 sm:px-4 ${
                  showCorrect
                    ? 'border-[#b8e62e] bg-[rgba(184,230,46,0.12)] shadow-[0_0_24px_-8px_rgba(184,230,46,0.5)]'
                    : showWrong
                      ? 'border-[#ff6b4a] bg-[rgba(255,107,74,0.1)]'
                      : isSelected
                        ? 'border-[#b8e62e]/70 bg-[rgba(184,230,46,0.08)]'
                        : 'border-[rgba(184,230,46,0.12)] hover:-translate-y-px hover:border-[rgba(184,230,46,0.4)] hover:bg-[rgba(184,230,46,0.05)]'
                } ${checked ? 'cursor-default' : ''}`}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="demo-question"
                  value={option.id}
                  checked={isSelected}
                  disabled={checked}
                  onChange={() => setSelected(option.id)}
                />
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                    showCorrect
                      ? 'border-[#b8e62e] bg-[#b8e62e] text-[#10160a]'
                      : showWrong
                        ? 'border-[#ff6b4a] bg-[#ff6b4a] text-white'
                        : 'border-[rgba(184,230,46,0.35)] text-[#d4f26a]'
                  }`}
                >
                  {showCorrect ? (
                    <Check size={15} />
                  ) : showWrong ? (
                    <X size={15} />
                  ) : (
                    String.fromCharCode(65 + index)
                  )}
                </span>
                <span className="text-sm leading-6 text-[#f2f5ef] sm:text-base">{option.text}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="relative mt-5 min-h-14" aria-live="polite">
        {checked && selectedOption ? (
          <div
            className={`flex items-start gap-2 rounded-xl p-3.5 text-sm leading-6 ${
              isCorrect
                ? 'bg-[rgba(184,230,46,0.12)] text-[#d4f26a]'
                : 'bg-[rgba(255,107,74,0.12)] text-[#ffb59f]'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="mt-1 shrink-0" size={17} />
            ) : (
              <X className="mt-1 shrink-0" size={17} />
            )}
            <p>
              <strong>{isCorrect ? 'Resposta certa. ' : 'Resposta incorreta. '}</strong>
              {selectedOption.explanation}
            </p>
          </div>
        ) : (
          <p className="pt-2 text-sm text-[#9db09a]">
            {selected ? 'Confira para ver a explicação.' : 'Escolha uma alternativa.'}
          </p>
        )}
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
        <small className="text-xs text-[#9db09a]">Exemplo: nada é salvo.</small>
        {checked ? (
          <button
            type="button"
            onClick={resetQuestion}
            className="inline-flex items-center gap-2 rounded-xl border border-[rgba(184,230,46,0.25)] px-4 py-2.5 text-sm font-semibold text-[#d4f26a] transition hover:bg-[rgba(184,230,46,0.1)] hover:text-white"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Tentar novamente
          </button>
        ) : (
          <button
            type="button"
            disabled={!selected}
            onClick={() => setChecked(true)}
            className="ed-btn-primary !px-4 !py-2.5 !text-sm"
          >
            Conferir resposta
          </button>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [modalMode, setModalMode] = useState<AuthMode | null>(null);
  const feature = features[activeFeature];

  function openModal(mode: AuthMode) {
    setModalMode(mode);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next = activeFeature;

    if (event.key === 'ArrowRight') {
      next = (activeFeature + 1) % features.length;
    } else if (event.key === 'ArrowLeft') {
      next = (activeFeature - 1 + features.length) % features.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = features.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setActiveFeature(next);
    document.getElementById(`feature-tab-${features[next].id}`)?.focus();
  }

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#070b08] text-[#f2f5ef]">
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
        className="pointer-events-none fixed -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #b8e62e, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-40 right-0 h-[380px] w-[520px] rounded-full opacity-10 blur-3xl"
        style={{ background: 'radial-gradient(circle, #e8c468, transparent 70%)' }}
      />

      <header className="sticky top-0 z-40 border-b border-[rgba(184,230,46,0.12)] bg-[rgba(7,11,8,0.85)] backdrop-blur-xl">
        <nav
          aria-label="Navegação principal"
          className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5 sm:px-8"
        >
          <Link
            href="/"
            aria-label="EdRush — página inicial"
            className="group inline-flex items-center gap-2.5 text-xl font-bold tracking-tight no-underline"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a] shadow-[0_8px_24px_-8px_rgba(184,230,46,0.7)] transition-transform group-hover:scale-105 group-hover:-rotate-6">
              <Zap size={18} aria-hidden="true" />
            </span>
            <span className="font-display">
              Ed<span className="text-[#b8e62e]">Rush</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium text-[#9db09a] md:flex">
            <Link href="#recursos" className="transition hover:text-[#d4f26a]">Recursos</Link>
            <Link href="#como-funciona" className="transition hover:text-[#d4f26a]">Como funciona</Link>
            <Link href="/concursos" className="transition hover:text-[#d4f26a]">Concursos</Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => openModal('login')}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[#d4f26a] transition hover:bg-[rgba(184,230,46,0.08)] hover:text-white sm:px-4"
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => openModal('signup')}
              className="ed-btn-primary !px-4 !py-2.5 !text-sm sm:!px-5"
            >
              Criar conta
            </button>
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:min-h-[640px] lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div className="relative z-10">
          <p className="ed-rise mb-5 inline-flex items-center gap-2 rounded-full border border-[rgba(184,230,46,0.25)] bg-[rgba(184,230,46,0.07)] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#d4f26a]">
            <Sparkles size={13} aria-hidden="true" />
            Preparação para concursos · Grátis
          </p>
          <h1
            className="ed-rise font-display max-w-xl text-5xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl"
            style={{ animationDelay: '60ms' }}
          >
            Estude respondendo.
            <span className="ed-text-gradient mt-1 block">Aprenda com cada erro.</span>
          </h1>
          <p
            className="ed-rise mt-6 max-w-xl text-base leading-7 text-[#9db09a] sm:text-lg sm:leading-8"
            style={{ animationDelay: '120ms' }}
          >
            Questões por disciplina, explicação logo após a resposta, simulados e
            acompanhamento do seu desempenho — tudo em um só lugar, sem enrolação.
          </p>

          <div
            className="ed-rise mt-8 flex flex-col gap-3 sm:flex-row"
            style={{ animationDelay: '180ms' }}
          >
            <button
              type="button"
              onClick={() => openModal('signup')}
              className="ed-btn-primary ed-shine"
            >
              Começar a estudar
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <Link
              href="/concursos"
              className="ed-btn-ghost"
            >
              Ver concursos
            </Link>
          </div>

          <p
            className="ed-rise mt-5 flex items-center gap-2 text-sm text-[#9db09a]"
            style={{ animationDelay: '240ms' }}
          >
            <Check size={17} className="text-[#b8e62e]" aria-hidden="true" />
            Recursos de estudo gratuitos. Sem cartão de crédito.
          </p>

          <div
            className="ed-rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#9db09a]"
            style={{ animationDelay: '300ms' }}
          >
            <span className="flex items-center gap-2">
              <span className="flex -space-x-2" aria-hidden="true">
                {['#b8e62e', '#4ade80', '#e8c468', '#ff6b4a'].map((c, i) => (
                  <span
                    key={i}
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#070b08] text-[10px] font-black text-[#10160a]"
                    style={{ background: c }}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                ))}
              </span>
              Estudantes ativos agora
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Timer size={15} className="text-[#b8e62e]" aria-hidden="true" /> Simulados cronometrados
            </span>
          </div>
        </div>

        <DemoQuestion />
      </section>

      {/* Marquee de disciplinas */}
      <div
        aria-hidden="true"
        className="ed-marquee overflow-hidden border-y border-[rgba(184,230,46,0.12)] bg-[rgba(184,230,46,0.04)] py-3.5"
      >
        <div className="ed-marquee-track flex w-max items-center gap-8 pr-8">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span key={i} className="flex items-center gap-8 whitespace-nowrap text-sm font-semibold text-[#9db09a]">
              {item}
              <Zap size={13} className="text-[#b8e62e]" />
            </span>
          ))}
        </div>
      </div>

      <section
        id="recursos"
        aria-labelledby="features-title"
        className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#b8e62e]">Recursos</p>
          <h2 id="features-title" className="font-display mt-3 text-3xl font-bold text-white sm:text-4xl">
            Um ciclo de estudo completo.
          </h2>
          <p className="mt-3 leading-7 text-[#9db09a]">
            Pratique, teste e acompanhe. Tudo em um só lugar.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Recursos do EdRush"
          onKeyDown={handleTabKeyDown}
          className="mt-8 flex flex-wrap gap-2"
        >
          {features.map((item, index) => {
            const isActive = index === activeFeature;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`feature-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`feature-panel-${item.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveFeature(index)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold transition ${
                  isActive
                    ? 'border-[#b8e62e] bg-[rgba(184,230,46,0.12)] text-[#d4f26a] shadow-[0_8px_24px_-10px_rgba(184,230,46,0.5)]'
                    : 'border-[rgba(184,230,46,0.14)] text-[#9db09a] hover:border-[rgba(184,230,46,0.4)] hover:text-white'
                }`}
              >
                <Icon size={15} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          id={`feature-panel-${feature.id}`}
          role="tabpanel"
          aria-labelledby={`feature-tab-${feature.id}`}
          className="ed-card mt-6 grid gap-8 p-5 sm:p-8 md:grid-cols-2 md:items-center"
        >
          <div>
            <h3 className="font-display text-2xl font-bold text-white">{feature.title}</h3>
            <p className="mt-3 max-w-lg leading-7 text-[#9db09a]">{feature.description}</p>
            <button
              type="button"
              onClick={() => openModal('signup')}
              className="mt-6 inline-flex items-center gap-2 font-bold text-[#b8e62e] transition hover:gap-3 hover:text-white"
            >
              Começar a estudar
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-2xl border border-[rgba(184,230,46,0.14)] bg-[rgba(7,11,8,0.8)] p-4 sm:p-5">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#9db09a]">
              {feature.id === 'questoes'
                ? 'Exemplos de questões'
                : feature.id === 'simulados'
                  ? 'Seu simulado'
                  : 'Desempenho por disciplina'}
            </p>
            <div className="divide-y divide-[rgba(184,230,46,0.1)]">
              {feature.rows.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="text-[#c9d6c2]">{label}</span>
                  <span className="shrink-0 font-bold text-[#d4f26a]">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        id="como-funciona"
        aria-labelledby="steps-title"
        className="border-t border-[rgba(184,230,46,0.12)] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#b8e62e]">Como funciona</p>
            <h2 id="steps-title" className="font-display mt-3 text-3xl font-bold text-white sm:text-4xl">
              Do zero à aprovação, sem complicação.
            </h2>
          </div>

          <ol className="mt-10 grid gap-4 sm:grid-cols-3">
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="ed-card ed-card-hover relative p-6">
                  <span
                    aria-hidden="true"
                    className="font-display absolute right-5 top-4 text-5xl font-bold text-[rgba(184,230,46,0.12)]"
                  >
                    {i + 1}
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#b8e62e,#22c55e)] text-[#10160a] shadow-[0_10px_24px_-8px_rgba(184,230,46,0.6)]">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <h3 className="font-display mt-5 text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#9db09a]">{step.description}</p>
                </li>
              );
            })}
          </ol>

          <div className="ed-card ed-shine mt-10 flex flex-col items-center gap-5 p-8 text-center sm:p-10">
            <h2 className="font-display max-w-xl text-3xl font-bold text-white sm:text-4xl">
              Pronto para <span className="ed-text-gradient">começar hoje?</span>
            </h2>
            <p className="max-w-lg leading-7 text-[#9db09a]">
              Crie sua conta em menos de um minuto e responda sua primeira questão agora.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => openModal('signup')} className="ed-btn-primary">
                Criar conta grátis
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => openModal('login')} className="ed-btn-ghost">
                Já tenho conta
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[rgba(184,230,46,0.12)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 text-sm text-[#9db09a] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>EdRush — preparação para concursos, acessível a todos.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacidade" className="transition hover:text-[#d4f26a]">Privacidade</Link>
            <Link href="/termos" className="transition hover:text-[#d4f26a]">Termos de Serviço</Link>
            <button type="button" onClick={() => openModal('login')} className="transition hover:text-[#d4f26a]">
              Entrar
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        open={modalMode !== null}
        initialMode={modalMode ?? 'login'}
        onClose={() => setModalMode(null)}
      />
    </main>
  );
}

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
  RotateCcw,
  X,
  Zap,
} from 'lucide-react';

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
      className="rounded-2xl p-5 sm:p-8 shadow-xl"
      style={{
        background: 'linear-gradient(145deg, rgba(17,26,20,0.95), rgba(13,20,16,0.9))',
        border: '1px solid rgba(74,124,58,0.2)',
      }}
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#2D5016]/30 pb-4 text-xs sm:text-sm">
        <p>
          <strong className="text-white">Português</strong>
          <span className="text-[#8FB078]/60"> · Concordância verbal</span>
        </p>
        <span className="shrink-0 text-[#8FB078]/40">Questão de exemplo</span>
      </div>

      <fieldset className="mt-1">
        <legend className="py-4 text-lg font-bold leading-snug text-white sm:text-xl" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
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
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition sm:px-4 ${
                  showCorrect
                    ? 'border-[#4A7C3A] bg-[#4A7C3A]/10'
                    : showWrong
                      ? 'border-[#B85C3A] bg-[#B85C3A]/10'
                      : isSelected
                        ? 'border-[#4A7C3A] bg-[#2D5016]/20'
                        : 'border-[#2D5016]/20 hover:border-[#4A7C3A]/50 hover:bg-[#2D5016]/10'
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
                      ? 'border-[#4A7C3A] bg-[#4A7C3A] text-[#0A0F0D]'
                      : showWrong
                        ? 'border-[#B85C3A] bg-[#B85C3A] text-white'
                        : 'border-[#8FB078]/30 text-[#8FB078]'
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
                <span className="text-sm leading-6 text-[#E8E8E8] sm:text-base">{option.text}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5 min-h-14" aria-live="polite">
        {checked && selectedOption ? (
          <div
            className={`flex items-start gap-2 rounded-lg p-3 text-sm leading-6 ${
              isCorrect
                ? 'bg-[#4A7C3A]/15 text-[#8FB078]'
                : 'bg-[#B85C3A]/15 text-[#D47A5A]'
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
          <p className="pt-2 text-sm text-[#8FB078]/50">
            {selected ? 'Confira para ver a explicação.' : 'Escolha uma alternativa.'}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <small className="text-xs text-[#8FB078]/40">Exemplo: nada é salvo.</small>
        {checked ? (
          <button
            type="button"
            onClick={resetQuestion}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2D5016]/30 px-4 py-2.5 text-sm font-semibold text-[#8FB078] transition hover:bg-[#2D5016]/20 hover:text-white"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Tentar novamente
          </button>
        ) : (
          <button
            type="button"
            disabled={!selected}
            onClick={() => setChecked(true)}
            className="rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              background: 'linear-gradient(135deg, #2D5016, #4A7C3A)',
              color: '#E8E8E8',
            }}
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
  const feature = features[activeFeature];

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
    <main className="min-h-screen bg-[#0A0F0D] text-[#E8E8E8]">
      {/* Background grid sutil */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#4A7C3A 1px, transparent 1px), linear-gradient(90deg, #4A7C3A 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      <header className="border-b border-[#2D5016]/20" style={{ background: 'rgba(10,15,13,0.95)', backdropFilter: 'blur(8px)' }}>
        <nav
          aria-label="Navegação principal"
          className="mx-auto flex h-[76px] max-w-6xl items-center justify-between px-5 sm:px-8"
        >
          <Link
            href="/"
            aria-label="EdRush — página inicial"
            className="inline-flex items-center gap-2 text-xl font-bold tracking-tight no-underline group"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, rgba(74,124,58,0.3), rgba(45,80,22,0.2))',
                border: '1px solid rgba(143,176,120,0.3)'
              }}
            >
              <Zap className="text-[#8FB078]" size={18} aria-hidden="true" />
            </div>
            <span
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
          </Link>

          <div className="hidden items-center gap-8 text-sm text-[#8FB078]/60 sm:flex">
            <Link href="#recursos" className="transition hover:text-[#8FB078]">
              Recursos
            </Link>
            <Link href="/concursos" className="transition hover:text-[#8FB078]">
              Concursos
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/auth/login"
              className="text-sm font-medium text-[#8FB078]/70 transition hover:text-white"
            >
              Entrar
            </Link>
            <Link
              href="/auth/signup"
              className="rounded-xl px-5 py-3 text-sm font-bold transition hover:-translate-y-0.5"
              style={{
                background: 'linear-gradient(135deg, #2D5016, #4A7C3A)',
                color: '#E8E8E8',
                boxShadow: '0 4px 20px -4px rgba(74,124,58,0.4)'
              }}
            >
              Criar conta
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:min-h-[665px] lg:grid-cols-2 lg:gap-16 lg:py-24">
        {/* Glow decorativo */}
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full blur-3xl opacity-15 pointer-events-none lg:left-0 lg:translate-x-0"
          style={{ background: 'radial-gradient(circle, #4A7C3A, transparent 70%)' }}
        />

        <div className="relative z-10">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.12em] text-[#4A7C3A] sm:text-sm">
            Preparação para concursos
          </p>
          <h1
            className="max-w-xl text-5xl font-black leading-[1.08] tracking-tight sm:text-6xl"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Estude respondendo.
            <span
              className="mt-1 block"
              style={{
                background: 'linear-gradient(135deg, #4A7C3A 0%, #8FB078 50%, #C9A961 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              Aprenda com cada erro.
            </span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-[#8FB078]/70 sm:text-lg sm:leading-8">
            Questões por disciplina, explicação logo após a resposta, simulados e
            acompanhamento do seu desempenho.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/auth/signup"
              className="inline-flex items-center justify-center gap-3 rounded-xl px-6 py-4 font-bold transition hover:-translate-y-0.5"
              style={{
                background: 'linear-gradient(135deg, #2D5016, #4A7C3A)',
                color: '#E8E8E8',
                boxShadow: '0 4px 20px -4px rgba(74,124,58,0.4)'
              }}
            >
              Começar a estudar
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link
              href="/concursos"
              className="inline-flex items-center justify-center rounded-xl border border-[#2D5016]/30 px-6 py-4 font-semibold text-[#8FB078] transition hover:border-[#4A7C3A]/50 hover:bg-[#2D5016]/10 hover:text-white"
            >
              Ver concursos
            </Link>
          </div>

          <p className="mt-5 flex items-center gap-2 text-sm text-[#8FB078]/60">
            <Check size={17} className="text-[#4A7C3A]" aria-hidden="true" />
            Recursos de estudo gratuitos.
          </p>
        </div>

        <DemoQuestion />
      </section>

      <section
        id="recursos"
        aria-labelledby="features-title"
        className="border-t border-[#2D5016]/20 py-16 sm:py-20"
        style={{ background: 'linear-gradient(180deg, rgba(17,26,20,0.5) 0%, rgba(10,15,13,1) 100%)' }}
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#4A7C3A]">
              Recursos
            </p>
            <h2 id="features-title" className="mt-3 text-3xl font-black text-white sm:text-4xl" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              Um ciclo de estudo completo.
            </h2>
            <p className="mt-3 leading-7 text-[#8FB078]/60">
              Pratique, teste e acompanhe. Tudo em um só lugar.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Recursos do EdRush"
            onKeyDown={handleTabKeyDown}
            className="mt-8 flex flex-wrap gap-2 border-b border-[#2D5016]/20"
          >
            {features.map((item, index) => {
              const isActive = index === activeFeature;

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
                  className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? 'border-[#4A7C3A] text-[#8FB078]'
                      : 'border-transparent text-[#8FB078]/50 hover:text-[#8FB078]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div
            id={`feature-panel-${feature.id}`}
            role="tabpanel"
            aria-labelledby={`feature-tab-${feature.id}`}
            className="grid gap-8 rounded-b-2xl border border-t-0 border-[#2D5016]/20 p-5 sm:p-8 md:grid-cols-2 md:items-center"
            style={{ background: 'rgba(17,26,20,0.5)' }}
          >
            <div>
              <h3 className="text-2xl font-bold text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{feature.title}</h3>
              <p className="mt-3 max-w-lg leading-7 text-[#8FB078]/60">
                {feature.description}
              </p>
              <Link
                href="/auth/signup"
                className="mt-6 inline-flex items-center gap-2 font-semibold text-[#4A7C3A] transition hover:text-[#8FB078]"
              >
                Começar a estudar
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-xl border border-[#2D5016]/20 p-4 sm:p-5" style={{ background: 'rgba(10,15,13,0.8)' }}>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#8FB078]/40">
                {feature.id === 'questoes'
                  ? 'Exemplos de questões'
                  : feature.id === 'simulados'
                    ? 'Seu simulado'
                    : 'Desempenho por disciplina'}
              </p>
              <div className="divide-y divide-[#2D5016]/20">
                {feature.rows.map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <span className="text-[#8FB078]/80">{label}</span>
                    <span className="shrink-0 font-semibold text-[#4A7C3A]">
                      {feature.id === 'questoes' && <BookOpen className="mr-2 inline" size={15} aria-hidden="true" />}
                      {feature.id === 'simulados' && <ClipboardCheck className="mr-2 inline" size={15} aria-hidden="true" />}
                      {feature.id === 'acompanhamento' && <BarChart3 className="mr-2 inline" size={15} aria-hidden="true" />}
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#2D5016]/20">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 text-sm text-[#8FB078]/50 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>EdRush — preparação para concursos, acessível a todos.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacidade" className="transition hover:text-[#8FB078]">
              Privacidade
            </Link>
            <Link href="/termos" className="transition hover:text-[#8FB078]">
              Termos de Serviço
            </Link>
            <Link href="/auth/login" className="transition hover:text-[#8FB078]">
              Entrar
            </Link>
          </div>
        </div>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
      `}</style>
    </main>
  );
}
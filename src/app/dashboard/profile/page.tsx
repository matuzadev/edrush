'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { usUserProfile } from '@/hooks/useProfile';
import { AvatarSelector } from '@/components/AvatarSelector';
import { AvatarBorder } from '@/components/AvatarBorder';
import { StoreItemPreview } from '@/components/store/StoreItemPreview';
import { AddFriendsModal } from '@/components/AddFriendsModal';
import { EditProfileModal } from '@/components/EditProfileModal';
import { FriendRequests } from '@/components/FriendRequests';
import { FriendProfileModal } from '@/components/FriendProfileModal';
import { NotificationBell } from '@/components/NotificationBell';
import { TIER_STYLE, MEDAL_CATEGORIES } from '@/lib/levels';
import type { Medal } from '@/lib/levels';
import { UnifiedNavbar } from '@/components/UnifiedNavbar';
import {
  ChevronLeft,
  MapPin,
  Calendar,
  Users,
  Edit,
  BookOpen,
  Target,
  Zap,
  LogOut,
  Copy,
  Check,
  Gift,
  Gem,
  ArrowRight,
  Flame,
  Lock,
  TrendingUp,
  Award,
  Crown,
  AlertCircle,
  Sparkles,
  Layers,
  X,
} from 'lucide-react';

// Mapa de cores por tier
const TIER_GLOW: Record<string, string> = {
  bronze:   'rgba(217,119,6,0.35)',
  silver:   'rgba(148,163,184,0.35)',
  gold:     'rgba(234,179,8,0.45)',
  platinum: 'rgba(167,139,250,0.45)',
};

const TIER_GRADIENT: Record<string, string> = {
  bronze:   'linear-gradient(135deg, rgba(120,53,15,0.6), rgba(92,44,10,0.3))',
  silver:   'rgba(51,65,85,0.5)',
  gold:     'linear-gradient(135deg, rgba(113,63,18,0.6), rgba(92,44,10,0.3))',
  platinum: 'linear-gradient(135deg, rgba(76,29,149,0.6), rgba(59,22,120,0.3))',
};

function accuracyColor(pct: number): string {
  if (pct >= 80) return '#4A7C3A';
  if (pct >= 60) return '#C9A961';
  return '#B85C3A';
}

type MasteryTier = {
  label: string;
  color: string;
  accent: string;
  glow: string;
  Icon: typeof Crown;
};

function getMasteryTier(accuracy: number): MasteryTier {
  if (accuracy >= 85) {
    return { label: 'Domínio',     color: '#4A7C3A', accent: '#8FB078', glow: 'rgba(74,124,58,0.35)', Icon: Crown };
  }
  if (accuracy >= 70) {
    return { label: 'Avançado',    color: '#2D5016', accent: '#4A7C3A', glow: 'rgba(45,80,22,0.35)',  Icon: Sparkles };
  }
  if (accuracy >= 55) {
    return { label: 'Em evolução', color: '#C9A961', accent: '#D4BC7A', glow: 'rgba(201,169,97,0.35)',  Icon: Target };
  }
  return     { label: 'Foco aqui',  color: '#B85C3A', accent: '#D47A5A', glow: 'rgba(184,92,58,0.35)',  Icon: AlertCircle };
}

function formatDisciplina(raw: string): string {
  return raw
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, signOut, isLoading: authLoading } = useAuth();
  const { profile, isLoading: profileLoading, error, updateProfile, fetchProfile } = usUserProfile();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editModalOrigin, setEditModalOrigin] = useState<DOMRect | null>(null);
  const [isAddFriendsOpen, setIsAddFriendsOpen] = useState(false);
  const [isFriendsPopupOpen, setIsFriendsPopupOpen] = useState(false);
  const [friendsCount, setFriendsCount] = useState<number | null>(null);
  const [viewingFriend, setViewingFriend] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('Todos');

  // Animação de entrada
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    fetch('/api/friends')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d) setFriendsCount(((d.friends as unknown[])?.length ?? 0));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/auth/login');
  }, [user, authLoading, router]);

  // IntersectionObserver para animações
  useEffect(() => {
    if (profileLoading || !containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('profile-animate-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    const elements = containerRef.current.querySelectorAll('.profile-animate');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [profileLoading]);

  const handleSaveProfile = async (data: {
    username: string;
    birthday: string;
    location: string;
    bio: string;
    avatar: number;
    foto_url?: string | null;
  }) => {
    setSaveError(null);
    try {
      const trimmedUsername = (data.username ?? '').trim();
      await updateProfile({
        ...(trimmedUsername.length >= 2 ? { username: trimmedUsername } : {}),
        bio: data.bio,
        birthday: data.birthday || undefined,
        location: data.location,
        avatar_id: data.avatar,
        ...(data.foto_url !== undefined ? { foto_url: data.foto_url } : {}),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao salvar perfil';
      setSaveError(message);
      throw err;
    }
  };

  const copyProfileUrl = () => {
    const url = `${window.location.origin}/perfil/${encodeURIComponent(profile.username)}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const formatAccountAge = () => {
    if (!profile.criado_em) return '';
    const diffDays = Math.ceil((Date.now() - new Date(profile.criado_em).getTime()) / 86400000);
    if (diffDays < 30) return `${diffDays} dia${diffDays !== 1 ? 's' : ''}`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} mes${Math.floor(diffDays / 30) > 1 ? 'es' : ''}`;
    const y = Math.floor(diffDays / 365);
    return `${y} ano${y > 1 ? 's' : ''}`;
  };

  const formatBirthday = (d?: string | null) =>
    d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : 'Não definido';

  const displayName = profile.username || profile.nome || 'Concurseiro';

  const CATEGORIES = ['Todos', ...MEDAL_CATEGORIES];
  const filteredMedals: Medal[] =
    activeCategory === 'Todos'
      ? profile.achievements
      : profile.achievements.filter((m) => m.category === activeCategory);

  const weeklyProgress = (profile as unknown as {
    weeklyProgress?: { day: string; date: string; answered: number; correct: number }[];
  }).weeklyProgress ?? [];

  const maxWeeklyAnswered = Math.max(...weeklyProgress.map((d) => d.answered), 1);

  const byDisciplina = (profile as unknown as {
    byDisciplina?: { disciplina: string; answered: number; correct: number; accuracy: number }[];
  }).byDisciplina ?? [];

  const maxDisciplinaAnswered = Math.max(...byDisciplina.map((d) => d.answered), 1);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#0A0F0D] flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-[#2D5016]/30 border-t-[#4A7C3A] rounded-full animate-spin" />
          <div className="absolute inset-0 w-16 h-16 border-4 border-[#4A7C3A]/20 border-b-[#8FB078] rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0F0D] text-[#E8E8E8]" ref={containerRef}>
      {/* Background grid sutil */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#4A7C3A 1px, transparent 1px), linear-gradient(90deg, #4A7C3A 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      <UnifiedNavbar title="Meu Perfil" />

      <main className="relative max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {profileLoading ? (
          <div className="flex items-center justify-center py-32">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-[#2D5016]/30 border-t-[#4A7C3A] rounded-full animate-spin" />
            </div>
          </div>
        ) : error ? (
          <div className="text-center py-32 text-[#8FB078]/60">{error}</div>
        ) : (
          <div className="space-y-6">
            {/* ── Hero Card ── */}
            <div className="profile-animate opacity-0 translate-y-6 transition-all duration-700 ease-out relative overflow-hidden rounded-3xl" style={{
              background: 'linear-gradient(145deg, rgba(17,26,20,0.98), rgba(13,20,16,0.95))',
              border: '1px solid rgba(74,124,58,0.2)'
            }}>
              {/* Glow decorativo */}
              <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
                style={{ background: 'radial-gradient(circle, #4A7C3A, transparent 70%)' }}
              />
              <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-10 pointer-events-none"
                style={{ background: 'radial-gradient(circle, #C9A961, transparent 70%)' }}
              />

              {/* Banner gradiente */}
              <div className="h-28 sm:h-32" style={{
                background: 'linear-gradient(135deg, rgba(45,80,22,0.4) 0%, rgba(74,124,58,0.2) 50%, rgba(201,169,97,0.1) 100%)'
              }} />

              <div className="relative px-6 sm:px-8 pb-8 -mt-16">
                {/* Avatar + Ações */}
                <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-6">
                  <div className="relative">
                    <AvatarBorder slug={profile.equippedBorder} size={112}>
                      <AvatarSelector selectedId={profile.avatar_id} size="lg" imageUrl={profile.foto_url} />
                    </AvatarBorder>
                    {/* Badge de nível */}
                    <div className="absolute -bottom-2 -right-2 px-3 py-1 rounded-full text-xs font-black border z-10" style={{
                      backgroundColor: 'rgba(10,15,13,0.95)',
                      borderColor: 'rgba(74,124,58,0.5)',
                      color: '#8FB078',
                      boxShadow: '0 0 12px rgba(74,124,58,0.3)'
                    }}>
                      Nv {profile.level}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={copyProfileUrl}
                      className="flex items-center gap-1.5 text-xs text-[#8FB078]/70 hover:text-[#8FB078] border border-[#2D5016]/30 hover:border-[#4A7C3A]/50 rounded-xl px-4 py-2 transition-all"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copiado!' : 'Compartilhar'}
                    </button>
                    <Link
                      href={`/perfil/${encodeURIComponent(displayName)}`}
                      target="_blank"
                      className="text-xs text-[#8FB078]/70 hover:text-[#8FB078] border border-[#2D5016]/30 hover:border-[#4A7C3A]/50 rounded-xl px-4 py-2 transition-all"
                    >
                      Ver público
                    </Link>
                  </div>
                </div>

                {/* Nome e badges */}
                <div className="mb-6">
                  <div className="flex items-center gap-3 flex-wrap mb-2">
                    <h1 className="text-3xl sm:text-4xl font-black text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                      {displayName}
                    </h1>
                    {profile.equippedBadges && profile.equippedBadges.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        {profile.equippedBadges.map((badge) => (
                          <div key={badge.id} title={badge.name}>
                            <StoreItemPreview item={badge} size={28} />
                          </div>
                        ))}
                      </div>
                    )}
                    <span className="px-3 py-1 rounded-full text-xs font-black border" style={{
                      background: 'rgba(45,80,22,0.3)',
                      borderColor: 'rgba(74,124,58,0.4)',
                      color: '#8FB078'
                    }}>
                      {profile.levelName}
                    </span>
                    {profile.streak > 0 && (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-[#C9A961] bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-full px-3 py-1">
                        <Flame className="w-3.5 h-3.5" />
                        {profile.streak} dias
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#8FB078]/50 font-mono">/perfil/{displayName}</p>
                  {profile.bio && (
                    <p className="text-[#8FB078]/80 text-sm mt-3 leading-relaxed italic max-w-lg border-l-2 border-[#2D5016]/50 pl-4">
                      {profile.bio}
                    </p>
                  )}
                </div>

                {/* Barra de XP */}
                <div className="mb-6 p-5 rounded-2xl" style={{
                  background: 'linear-gradient(135deg, rgba(45,80,22,0.15), rgba(17,26,20,0.5))',
                  border: '1px solid rgba(74,124,58,0.15)'
                }}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-[#8FB078]/60 uppercase tracking-widest">
                      Progresso de nível
                    </span>
                    <span className="text-sm font-black text-[#4A7C3A]">
                      {profile.xp.toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                  <div className="h-3 bg-[#0A0F0D] rounded-full overflow-hidden border border-[#2D5016]/30">
                    <div
                      className="h-full rounded-full transition-all duration-1000 ease-out relative"
                      style={{
                        width: `${profile.xpProgressPct}%`,
                        background: 'linear-gradient(90deg, #2D5016, #4A7C3A, #8FB078)',
                        boxShadow: '0 0 16px rgba(74,124,58,0.4)'
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                    </div>
                  </div>
                  <div className="flex justify-between mt-2 text-[11px] text-[#8FB078]/40">
                    <span>{profile.xpIntoLevel.toLocaleString('pt-BR')} / {profile.xpNeeded.toLocaleString('pt-BR')} XP</span>
                    <span>+{(profile.xpNeeded - profile.xpIntoLevel).toLocaleString('pt-BR')} para Nível {profile.level + 1}</span>
                  </div>
                </div>

                {/* Welcome Kit */}
                {profile.hasWelcomeKit && (
                  <div className="mb-6 overflow-hidden rounded-2xl border border-[#C9A961]/20" style={{
                    background: 'linear-gradient(135deg, rgba(201,169,97,0.08), rgba(45,80,22,0.05))'
                  }}>
                    <div className="flex items-center gap-3 border-b border-[#C9A961]/10 px-5 py-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C9A961]/10 text-[#C9A961]">
                        <Gift className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider text-[#C9A961]">Kit de boas-vindas</p>
                        <p className="text-[11px] text-[#8FB078]/50">Sua jornada começou com recompensas especiais.</p>
                      </div>
                      <Link
                        href="/dashboard/inventario"
                        className="ml-auto hidden items-center gap-1 text-xs font-bold text-[#4A7C3A] hover:text-[#8FB078] sm:flex transition-colors"
                      >
                        Ver inventário <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <div className="grid grid-cols-3 divide-x divide-[#C9A961]/10">
                      <div className="flex items-center justify-center gap-2 px-2 py-3 text-center">
                        <Gem className="h-4 w-4 shrink-0 text-[#8FB078]" />
                        <span className="text-[11px] font-bold text-[#E8E8E8]">500 cristais</span>
                      </div>
                      <div className="flex items-center justify-center gap-2 px-2 py-3 text-center">
                        <Zap className="h-4 w-4 shrink-0 text-[#4A7C3A]" />
                        <span className="text-[11px] font-bold text-[#E8E8E8]">50 XP</span>
                      </div>
                      <div className="flex items-center justify-center gap-2 px-2 py-3 text-center">
                        <Award className="h-4 w-4 shrink-0 text-[#C9A961]" />
                        <span className="text-[11px] font-bold text-[#E8E8E8]">Medalha Recruta</span>
                      </div>
                    </div>
                  </div>
                )}

                {saveError && (
                  <p className="text-[#B85C3A] text-xs mb-4 bg-[#B85C3A]/10 border border-[#B85C3A]/20 rounded-xl px-4 py-3">
                    {saveError}
                  </p>
                )}

                {/* Botões de ação */}
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    id="btn-editar-perfil"
                    onClick={(e) => {
                      setEditModalOrigin((e.currentTarget as HTMLButtonElement).getBoundingClientRect());
                      setIsEditModalOpen(true);
                    }}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all hover:-translate-y-0.5"
                    style={{
                      background: 'linear-gradient(135deg, #2D5016, #4A7C3A)',
                      color: '#E8E8E8',
                      boxShadow: '0 4px 20px -4px rgba(74,124,58,0.4)'
                    }}
                  >
                    <Edit className="w-4 h-4" />
                    Editar Perfil
                  </button>
                  <button
                    onClick={() => setIsFriendsPopupOpen(true)}
                    className="relative flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm text-[#8FB078] hover:text-white transition-all border border-[#2D5016]/30 hover:border-[#4A7C3A]/50 hover:bg-[#2D5016]/20"
                  >
                    <Users className="w-4 h-4 text-[#4A7C3A]" />
                    <span className="hidden sm:inline">Amigos</span>
                    {friendsCount !== null && friendsCount > 0 && (
                      <span className="ml-1 min-w-[22px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center bg-[#4A7C3A] text-[#0A0F0D]">
                        {friendsCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* ── Programa de Indicação ── */}
            <Link
              href="/dashboard/referral"
              className="profile-animate opacity-0 translate-y-6 transition-all duration-700 ease-out group relative block overflow-hidden rounded-2xl"
              style={{
                background: 'linear-gradient(135deg, rgba(45,80,22,0.3) 0%, rgba(10,15,13,0.9) 50%, rgba(74,124,58,0.15) 100%)',
                border: '1px solid rgba(74,124,58,0.25)',
                transitionDelay: '100ms'
              }}
            >
              <div className="absolute -left-12 -top-12 w-44 h-44 rounded-full blur-3xl pointer-events-none opacity-30"
                style={{ background: 'radial-gradient(circle, #4A7C3A 0%, transparent 70%)' }}
              />

              <div className="relative flex items-center gap-4 px-6 py-5">
                <div className="shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center" style={{
                  background: 'linear-gradient(135deg, rgba(74,124,58,0.3), rgba(45,80,22,0.2))',
                  border: '1px solid rgba(143,176,120,0.3)',
                  transform: 'rotate(-6deg)'
                }}>
                  <Gift size={22} className="text-[#8FB078]" strokeWidth={2.2} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#4A7C3A] text-[#0A0F0D]">
                      Bônus Exclusivo
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black leading-tight text-white group-hover:text-[#8FB078] transition-colors">
                    Programa de Indicação
                  </h3>
                  <p className="text-xs text-[#8FB078]/60 mt-0.5">
                    Convide amigos concurseiros para estudar gratuitamente no EdRush.
                  </p>
                </div>

                <div className="shrink-0 hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-xl font-black text-xs transition-all group-hover:gap-2.5 bg-[#4A7C3A] text-[#0A0F0D]">
                  Indicar agora
                  <ArrowRight size={14} strokeWidth={3} />
                </div>
              </div>
            </Link>

            {/* ── Stats Grid ── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 profile-animate opacity-0 translate-y-6 transition-all duration-700 ease-out" style={{ transitionDelay: '200ms' }}>
              {[
                { label: 'Questões', value: profile.totalAnswered?.toLocaleString('pt-BR') ?? '0', icon: Target, color: '#4A7C3A' },
                { label: 'Precisão', value: `${profile.accuracy ?? 0}%`, icon: TrendingUp, color: '#8FB078' },
                { label: 'Tempo', value: profile.studyHours ? `${Math.round(profile.studyHours)}h` : '0h', icon: Zap, color: '#C9A961' },
                { label: 'Medalhas', value: `${profile.medals}/${profile.totalMedals}`, icon: Award, color: '#2D5016' }
              ].map((stat, i) => (
                <div key={i} className="p-5 rounded-2xl text-center" style={{
                  background: 'linear-gradient(145deg, rgba(17,26,20,0.9), rgba(13,20,16,0.8))',
                  border: '1px solid rgba(74,124,58,0.12)'
                }}>
                  <div className="w-10 h-10 rounded-xl mx-auto mb-3 flex items-center justify-center" style={{
                    background: `${stat.color}15`,
                    border: `1px solid ${stat.color}30`
                  }}>
                    <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                  </div>
                  <p className="text-2xl font-black text-white mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{stat.value}</p>
                  <p className="text-[10px] font-bold text-[#8FB078]/50 uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* ── Info Grid ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 profile-animate opacity-0 translate-y-6 transition-all duration-700 ease-out" style={{ transitionDelay: '300ms' }}>
              <div className="p-5 rounded-2xl flex items-center gap-4" style={{
                background: 'linear-gradient(145deg, rgba(17,26,20,0.9), rgba(13,20,16,0.8))',
                border: '1px solid rgba(74,124,58,0.12)'
              }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#2D5016]/20 border border-[#2D5016]/30">
                  <Calendar className="w-5 h-5 text-[#4A7C3A]" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#8FB078]/50 uppercase tracking-wider">Membro há</p>
                  <p className="text-sm font-bold text-white">{formatAccountAge()}</p>
                </div>
              </div>
              <div className="p-5 rounded-2xl flex items-center gap-4" style={{
                background: 'linear-gradient(145deg, rgba(17,26,20,0.9), rgba(13,20,16,0.8))',
                border: '1px solid rgba(74,124,58,0.12)'
              }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#2D5016]/20 border border-[#2D5016]/30">
                  <MapPin className="w-5 h-5 text-[#4A7C3A]" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#8FB078]/50 uppercase tracking-wider">Localização</p>
                  <p className="text-sm font-bold text-white">{profile.location || 'Não definida'}</p>
                </div>
              </div>
            </div>

            {/* ── Desempenho por Disciplina ── */}
            {byDisciplina.length > 0 && (
              <div className="profile-animate opacity-0 translate-y-6 transition-all duration-700 ease-out relative overflow-hidden rounded-3xl p-6" style={{
                background: 'linear-gradient(145deg, rgba(17,26,20,0.98), rgba(13,20,16,0.95))',
                border: '1px solid rgba(74,124,58,0.15)',
                transitionDelay: '400ms'
              }}>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#2D5016]/20 border border-[#2D5016]/30">
                    <BookOpen className="w-5 h-5 text-[#4A7C3A]" />
                  </div>
                  <h3 className="text-lg font-black text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Desempenho por Disciplina</h3>
                </div>

                <div className="space-y-3">
                  {byDisciplina.sort((a, b) => b.answered - a.answered).slice(0, 6).map((d) => {
                    const tier = getMasteryTier(d.accuracy);
                    const volumePct = (d.answered / maxDisciplinaAnswered) * 100;
                    return (
                      <div key={d.disciplina} className="group p-4 rounded-xl transition-all hover:bg-[#2D5016]/10" style={{
                        border: '1px solid rgba(74,124,58,0.08)'
                      }}>
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{
                            background: `${tier.color}15`,
                            border: `1px solid ${tier.color}30`
                          }}>
                            <tier.Icon size={16} style={{ color: tier.color }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="text-sm font-bold text-white truncate">{formatDisciplina(d.disciplina)}</p>
                              <div className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-md" style={{
                                background: `${tier.color}15`,
                                border: `1px solid ${tier.color}30`
                              }}>
                                <span className="text-[9px] font-bold uppercase tracking-wide" style={{ color: tier.color }}>
                                  {tier.label}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-[#8FB078]/50 mb-2">
                              <span><span className="font-bold text-[#8FB078] tabular-nums">{d.answered}</span> resp.</span>
                              <span className="text-[#2D5016]">·</span>
                              <span><span className="font-bold tabular-nums" style={{ color: tier.accent }}>{d.correct}</span> acertos</span>
                              <span className="text-[#2D5016]">·</span>
                              <span className="font-bold tabular-nums" style={{ color: tier.color }}>{d.accuracy}%</span>
                            </div>
                            <div className="relative h-1.5 bg-[#0A0F0D] rounded-full overflow-hidden">
                              <div className="absolute inset-y-0 left-0 rounded-full transition-all duration-700" style={{
                                width: `${volumePct}%`,
                                background: `linear-gradient(90deg, ${tier.color}, ${tier.accent})`,
                                boxShadow: `0 0 8px ${tier.glow}`
                              }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 pt-4 flex items-center justify-center gap-4 flex-wrap border-t border-[#2D5016]/20">
                  {[
                    { label: 'Domínio', min: '85%+', color: '#4A7C3A' },
                    { label: 'Avançado', min: '70%+', color: '#2D5016' },
                    { label: 'Em evolução', min: '55%+', color: '#C9A961' },
                    { label: 'Foco aqui', min: '<55%', color: '#B85C3A' },
                  ].map((t) => (
                    <div key={t.label} className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ background: t.color, boxShadow: `0 0 6px ${t.color}88` }} />
                      <span className="text-[10px] font-semibold text-[#8FB078]/50">
                        {t.label} <span className="text-[#8FB078]/30 font-normal">({t.min})</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Medalhas ── */}
            <div className="profile-animate opacity-0 translate-y-6 transition-all duration-700 ease-out relative overflow-hidden rounded-3xl p-6" style={{
              background: 'linear-gradient(145deg, rgba(17,26,20,0.98), rgba(13,20,16,0.95))',
              border: '1px solid rgba(74,124,58,0.15)',
              transitionDelay: '500ms'
            }}>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#C9A961]/10 border border-[#C9A961]/20">
                    <Award size={18} className="text-[#C9A961]" />
                  </div>
                  <h3 className="text-lg font-black text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Medalhas</h3>
                </div>
                <span className="text-xs font-bold text-[#8FB078]/50 bg-[#2D5016]/20 border border-[#2D5016]/30 rounded-full px-3 py-1">
                  {profile.medals} / {profile.totalMedals} desbloqueadas
                </span>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      activeCategory === cat
                        ? 'bg-[#4A7C3A] text-[#0A0F0D]'
                        : 'bg-[#2D5016]/20 text-[#8FB078]/60 border border-[#2D5016]/30 hover:text-[#8FB078] hover:border-[#4A7C3A]/40'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredMedals.map((m) => {
                  const ts = TIER_STYLE[m.tier];
                  return (
                    <div
                      key={m.id}
                      title={m.description}
                      className="relative flex items-center gap-3 rounded-xl border px-4 py-3 transition-all overflow-hidden"
                      style={{
                        background: m.unlocked ? TIER_GRADIENT[m.tier] : 'rgba(17,26,20,0.5)',
                        borderColor: m.unlocked ? 'rgba(74,124,58,0.3)' : 'rgba(45,80,22,0.2)',
                        opacity: m.unlocked ? 1 : 0.5,
                        boxShadow: m.unlocked ? `0 0 12px ${TIER_GLOW[m.tier]}` : 'none'
                      }}
                    >
                      <span className={`text-2xl shrink-0 ${m.unlocked ? '' : 'grayscale opacity-40'}`}>
                        {m.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-bold leading-tight truncate ${m.unlocked ? 'text-white' : 'text-[#8FB078]/40'}`}>
                          {m.label}
                        </p>
                        <p className="text-[10px] text-[#8FB078]/40 capitalize">{ts.label}</p>
                      </div>
                      {m.unlocked ? (
                        <span className="text-xs font-black shrink-0 text-[#4A7C3A]">✓</span>
                      ) : (
                        <Lock className="w-3.5 h-3.5 shrink-0 text-[#2D5016]/50" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}
      </main>

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveProfile}
        onBorderEquipped={() => fetchProfile()}
        onSealsEquipped={() => fetchProfile()}
        originRect={editModalOrigin}
        initialData={{
          username: profile.username,
          email: profile.email,
          birthday: profile.birthday ?? '',
          location: profile.location ?? '',
          bio: profile.bio ?? '',
          avatar: profile.avatar_id,
          foto_url: profile.foto_url,
        }}
      />
      <AddFriendsModal
        isOpen={isAddFriendsOpen}
        onClose={() => setIsAddFriendsOpen(false)}
      />

      {/* Popup de Amigos */}
      {isFriendsPopupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(10,15,13,0.9)', backdropFilter: 'blur(8px)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Amigos"
          onClick={(e) => { if (e.target === e.currentTarget) setIsFriendsPopupOpen(false); }}
        >
          <style>{`
            @keyframes friendsPopupEnter {
              from { opacity: 0; transform: scale(0.96) translateY(8px); }
              to   { opacity: 1; transform: scale(1) translateY(0); }
            }
          `}</style>
          <div
            className="relative w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden rounded-2xl"
            style={{
              background: 'linear-gradient(145deg, rgba(17,26,20,0.98), rgba(13,20,16,0.95))',
              border: '1px solid rgba(74,124,58,0.2)',
              boxShadow: '0 20px 60px -12px rgba(0,0,0,0.7)',
              animation: 'friendsPopupEnter 0.2s ease-out'
            }}
          >
            <div className="shrink-0 flex items-center gap-3 px-5 pt-5 pb-4 border-b border-[#2D5016]/20">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[#2D5016]/20 border border-[#2D5016]/30">
                <Users size={16} className="text-[#4A7C3A]" strokeWidth={2.2} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-white text-base leading-tight">Seus amigos</h3>
                <p className="text-[11px] text-[#8FB078]/50">
                  {friendsCount === null ? '…' : `${friendsCount} ${friendsCount === 1 ? 'pessoa' : 'pessoas'}`}
                </p>
              </div>
              <button
                onClick={() => { setIsFriendsPopupOpen(false); setIsAddFriendsOpen(true); }}
                className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition bg-[#4A7C3A] text-[#0A0F0D] hover:bg-[#8FB078]"
              >
                <span className="text-base leading-none font-black">+</span>
                <span className="hidden sm:inline">Encontrar</span>
              </button>
              <button
                onClick={() => setIsFriendsPopupOpen(false)}
                className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-[#8FB078]/50 hover:text-white hover:bg-[#2D5016]/20 transition"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-4 py-4">
              <FriendRequests
                onViewProfile={(username) => {
                  setIsFriendsPopupOpen(false);
                  setViewingFriend(username);
                }}
              />
            </div>
          </div>
        </div>
      )}
      <FriendProfileModal
        username={viewingFriend}
        onClose={() => setViewingFriend(null)}
      />

      {/* Estilos globais para animações */}
      <style>{`
        .profile-animate-visible {
          opacity: 1 !important;
          transform: translateY(0) !important;
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer {
          animation: shimmer 2s ease-in-out infinite;
        }
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
}
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Grid,
  Images,
  Monitor,
  Pause,
  Play,
  Search,
  Sparkles,
  Tv,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { ANIMATION_PRESETS, THEME_PALETTES } from '../../data/seedData';
import type { AnimationPresetKey, PaletteKey, StageMode } from '../../types';
import { playCelebrationFanfare, playSpotlightWhoosh, playStageChime } from '../../lib/stageAudio';
import { StageDisplayPage } from './StageDisplayPage';

interface StageControllerPageProps {
  onNavigateRoute: (path: string) => void;
}

const STAGE_MODE_CARDS: Array<{
  key: StageMode;
  ar: string;
  en: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'countdown', ar: 'العد التنازلي + الذكريات', en: 'Countdown + Slides', icon: Clock },
  { key: 'spotlight', ar: 'عرض الطالب', en: 'Student Spotlight', icon: UserCheck },
  { key: 'valedictorian', ar: 'أوائل الدفعة', en: 'Top Graduates', icon: Award },
  { key: 'mosaic', ar: 'صور الدفعة', en: 'Class Wall', icon: Grid },
  { key: 'faculty', ar: 'الأساتذة', en: 'Faculty Wall', icon: Users },
  { key: 'memories', ar: 'سلايدز الذكريات', en: 'Memories Only', icon: Images },
  { key: 'standby', ar: 'شاشة الترحيب', en: 'Welcome Screen', icon: Tv },
  { key: 'paused', ar: 'استراحة', en: 'Intermission', icon: Pause },
];

export const StageControllerPage: React.FC<StageControllerPageProps> = ({ onNavigateRoute }) => {
  const { state, lang, isRtl, setLang, sendStageCommand } = usePortal();
  const stage = state.stageLive;

  const [queueSearch, setQueueSearch] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showMonitor, setShowMonitor] = useState(true);
  const [tickerDraft, setTickerDraft] = useState(
    lang === 'ar' ? stage.ticker_text_ar : stage.ticker_text_en
  );

  useEffect(() => {
    setTickerDraft(lang === 'ar' ? stage.ticker_text_ar : stage.ticker_text_en);
  }, [lang, stage.ticker_text_ar, stage.ticker_text_en]);

  const roster = useMemo(
    () =>
      state.graduates
        .filter((g) => g.is_visible)
        .sort((a, b) => a.display_order - b.display_order),
    [state.graduates]
  );

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (g) =>
        g.full_name_ar.toLowerCase().includes(q) ||
        g.full_name_en.toLowerCase().includes(q) ||
        g.stage_number.includes(q) ||
        g.department_code.toLowerCase().includes(q)
    );
  }, [roster, queueSearch]);

  const currentIdx = Math.max(
    0,
    roster.findIndex((g) => g.id === stage.active_graduate_id)
  );
  const activeGrad = roster[currentIdx] || roster[0] || null;
  const activeModeLabel = STAGE_MODE_CARDS.find((m) => m.key === stage.mode);

  const spotlightIndex = useCallback(
    (idx: number) => {
      if (!roster.length) return;
      const safe = ((idx % roster.length) + roster.length) % roster.length;
      const grad = roster[safe];
      if (soundEnabled) playSpotlightWhoosh();
      sendStageCommand({
        mode: 'spotlight',
        active_graduate_id: grad.id,
        active_order_index: safe,
        reveal_step: 3,
      });
    },
    [roster, sendStageCommand, soundEnabled]
  );

  const cycleRevealStep = useCallback(() => {
    const nextStep = stage.reveal_step >= 3 ? 1 : ((stage.reveal_step + 1) as 1 | 2 | 3);
    if (soundEnabled) playStageChime();
    sendStageCommand({ mode: 'spotlight', reveal_step: nextStep });
  }, [stage.reveal_step, sendStageCommand, soundEnabled]);

  const triggerGoldBurst = useCallback(() => {
    if (soundEnabled) playCelebrationFanfare();
    sendStageCommand({
      celebration_burst_seq: (stage.celebration_burst_seq || 0) + 1,
    });
  }, [stage.celebration_burst_seq, sendStageCommand, soundEnabled]);

  // Keyboard shortcuts for smooth live ceremony operation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        spotlightIndex(currentIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        spotlightIndex(currentIdx - 1);
      } else if (e.code === 'Space') {
        e.preventDefault();
        cycleRevealStep();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (soundEnabled) playStageChime();
        sendStageCommand({ mode: 'standby' });
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        sendStageCommand({ mode: 'paused' });
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        triggerGoldBurst();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentIdx, spotlightIndex, cycleRevealStep, triggerGoldBurst, sendStageCommand, soundEnabled]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Clean Minimal Top Bar */}
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => onNavigateRoute('/')}
            className="font-display text-lg font-bold text-[var(--gold-400)] whitespace-nowrap cursor-pointer"
          >
            {state.settings.brand_mark}
          </button>
          <span className="h-4 w-[1px] bg-[var(--border-hairline)]" aria-hidden="true" />
          <span className="text-sm font-medium text-[var(--text-primary)]">
            {lang === 'ar' ? 'وحدة التحكم المباشر' : 'Live Stage Controller'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMonitor((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              showMonitor
                ? 'border-[var(--gold-400)] text-[var(--gold-300)] bg-[var(--bg-elevated)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'معاينة الشاشة' : 'Monitor'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[var(--gold-400)]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? (lang === 'ar' ? 'صوت' : 'Sound') : (lang === 'ar' ? 'صامت' : 'Muted')}</span>
          </button>

          <a
            href="/stage"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-gold-solid whitespace-nowrap"
          >
            <span>{lang === 'ar' ? 'فتح شاشة البروجكتور' : 'Open Projector Screen'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={() => onNavigateRoute('/admin')}
            className="px-3 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {lang === 'ar' ? 'الإدارة' : 'Admin'}
          </button>

          <button
            type="button"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="px-3 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
          >
            {lang === 'ar' ? 'EN' : 'AR'}
          </button>
        </div>
      </header>

      {/* Main Clean 2-Column Live Deck */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 lg:p-6">
        {/* LEFT COLUMN (4 cols): Student Queue */}
        <aside className="lg:col-span-4 surface-panel rounded-2xl flex flex-col lg:max-h-[calc(100vh-104px)] overflow-hidden">
          <div className="p-4 border-b border-[var(--border-hairline)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {lang === 'ar' ? 'قائمة الطلاب' : 'Students Queue'}
              </span>
              <span className="text-xs font-mono-tabular text-[var(--gold-400)]">
                {roster.length} {lang === 'ar' ? 'طالب' : 'students'}
              </span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="search"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'بحث بالاسم أو رقم المسرح...' : 'Search by name or #...'}
                className="w-full ps-9 pe-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-400)]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {filteredQueue.map((g) => {
              const isCurrent = g.id === stage.active_graduate_id && stage.mode === 'spotlight';
              const idx = roster.findIndex((r) => r.id === g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => spotlightIndex(idx)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 text-start transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--gold-400)]/15 border-s-2 border-[var(--gold-400)]'
                      : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <img
                    src={g.photo_url}
                    alt=""
                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[var(--border-hairline)]"
                    style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-[var(--gold-400)]">
                      <span>#{g.stage_number}</span>
                      <span className="opacity-50">·</span>
                      <span>{g.department_code}</span>
                    </div>
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--gold-400)] text-black shrink-0">
                      {lang === 'ar' ? 'معروض' : 'LIVE'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT COLUMN (8 cols): Live Preview + Clean Controls */}
        <section className="lg:col-span-8 flex flex-col gap-5">
          {/* 1. Live Projector Preview */}
          {showMonitor && (
            <div className="surface-panel rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {lang === 'ar' ? 'المعروض الآن على شاشة القاعة:' : 'Currently on Projector:'}{' '}
                  <strong className="text-[var(--gold-300)]">
                    {activeModeLabel ? (lang === 'ar' ? activeModeLabel.ar : activeModeLabel.en) : stage.mode}
                  </strong>
                </span>
                <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">16:9 LIVE</span>
              </div>
              <div className="aspect-[16/9] w-full">
                <StageDisplayPage embedded={true} />
              </div>
            </div>
          )}

          {/* 2. Primary Student Playback Bar */}
          <div className="surface-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {activeGrad && (
                  <img
                    src={activeGrad.photo_url}
                    alt=""
                    className="w-12 h-12 rounded-xl object-cover border border-[var(--border-strong)] shrink-0"
                    style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
                  />
                )}
                <div className="min-w-0">
                  <div className="text-xs text-[var(--text-muted)]">
                    {lang === 'ar' ? 'الطالب المحدد' : 'Selected Student'}
                  </div>
                  <div className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
                    {activeGrad
                      ? `#${activeGrad.stage_number} · ${lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}`
                      : '—'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => spotlightIndex(currentIdx - 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                  <span>{lang === 'ar' ? 'السابق' : 'Prev'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => spotlightIndex(currentIdx + 1)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-gold-solid cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'الطالب التالي' : 'Next Student'}</span>
                  {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={triggerGoldBurst}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--gold-400)] text-[var(--gold-300)] hover:bg-[var(--gold-400)]/15 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'احتفال 3D' : 'Gold Burst'}</span>
                </button>
              </div>
            </div>

            {/* Reveal Steps */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-muted)]">
                  {lang === 'ar' ? 'طريقة ظهور البطاقة:' : 'Card Reveal:'}
                </span>
                {([1, 2, 3] as const).map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => {
                      if (soundEnabled) playStageChime();
                      sendStageCommand({ mode: 'spotlight', reveal_step: step });
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      stage.reveal_step === step
                        ? 'bg-gold-solid font-semibold'
                        : 'surface-elevated text-[var(--text-secondary)]'
                    }`}
                  >
                    {step === 1
                      ? lang === 'ar' ? '١. الاسم' : '1. Name'
                      : step === 2
                      ? lang === 'ar' ? '٢. المشروع' : '2. Project'
                      : lang === 'ar' ? '٣. الكل' : '3. Full'}
                  </button>
                ))}
              </div>

              <div className="text-[11px] text-[var(--text-muted)] hidden sm:flex items-center gap-3 font-mono-tabular">
                <span>← → {lang === 'ar' ? 'تنقل' : 'Nav'}</span>
                <span>·</span>
                <span>Space {lang === 'ar' ? 'كشف' : 'Reveal'}</span>
                <span>·</span>
                <span>B {lang === 'ar' ? 'احتفال' : 'Burst'}</span>
              </div>
            </div>
          </div>

          {/* 3. Clean Stage Modes + Countdown Timer Controls */}
          <div className="surface-panel rounded-2xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {lang === 'ar' ? 'أوضاع الشاشة' : 'Screen Modes'}
              </div>

              {/* Inline Countdown Timer Control */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-muted)]">
                  {lang === 'ar' ? 'مؤقت العد التنازلي (دقيقة):' : 'Countdown (mins):'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={stage.countdown_minutes}
                  onChange={(e) =>
                    sendStageCommand({ countdown_minutes: Math.max(1, Number(e.target.value)) })
                  }
                  className="w-16 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    sendStageCommand({
                      mode: 'countdown',
                      countdown_running: !stage.countdown_running,
                      countdown_started_at: !stage.countdown_running ? Date.now() : null,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    stage.countdown_running && stage.mode === 'countdown'
                      ? 'bg-[var(--gold-400)]/20 border border-[var(--gold-400)] text-[var(--gold-300)]'
                      : 'bg-gold-solid'
                  }`}
                >
                  {stage.countdown_running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {stage.countdown_running
                      ? lang === 'ar' ? 'إيقاف' : 'Pause'
                      : lang === 'ar' ? 'تشغيل العد + الذكريات' : 'Start Timer + Slides'}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STAGE_MODE_CARDS.map((m) => {
                const Icon = m.icon;
                const active = stage.mode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      if (soundEnabled) playStageChime();
                      sendStageCommand({
                        mode: m.key,
                        ...(m.key === 'countdown' && !stage.countdown_running
                          ? { countdown_running: true, countdown_started_at: Date.now() }
                          : {}),
                      });
                    }}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-medium border transition-all text-start cursor-pointer ${
                      active
                        ? 'bg-gold-solid border-transparent font-semibold shadow-md'
                        : 'surface-elevated border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{lang === 'ar' ? m.ar : m.en}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Appearance & Lower Ticker Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-4 border-t border-[var(--border-hairline)] items-end">
              <div className="md:col-span-3">
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'حركة الانتقال' : 'Transition'}
                </label>
                <select
                  value={stage.entrance_effect}
                  onChange={(e) =>
                    sendStageCommand({ entrance_effect: e.target.value as AnimationPresetKey })
                  }
                  className="w-full px-2.5 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                >
                  {ANIMATION_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {lang === 'ar' ? p.name_ar : p.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'ألوان البروجكتور' : 'Screen Palette'}
                </label>
                <select
                  value={stage.palette_override}
                  onChange={(e) =>
                    sendStageCommand({ palette_override: e.target.value as PaletteKey | '' })
                  }
                  className="w-full px-2.5 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                >
                  <option value="">{lang === 'ar' ? 'نفس ألوان الموقع' : 'Match Site'}</option>
                  {THEME_PALETTES.map((p) => (
                    <option key={p.key} value={p.key}>
                      {lang === 'ar' ? p.name_ar : p.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-6 flex items-center gap-2">
                <div className="flex-1">
                  <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                    {lang === 'ar' ? 'الشريط السفلي على الشاشة' : 'Bottom Screen Ticker'}
                  </label>
                  <input
                    type="text"
                    value={tickerDraft}
                    onChange={(e) => setTickerDraft(e.target.value)}
                    placeholder={lang === 'ar' ? 'اكتب رسالة سريعة تظهر أسفل الشاشة...' : 'Short message along bottom...'}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    sendStageCommand(
                      lang === 'ar'
                        ? { ticker_text_ar: tickerDraft, show_ticker: true }
                        : { ticker_text_en: tickerDraft, show_ticker: true }
                    )
                  }
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer whitespace-nowrap"
                >
                  {lang === 'ar' ? 'عرض' : 'Send'}
                </button>
                <button
                  type="button"
                  onClick={() => sendStageCommand({ show_ticker: !stage.show_ticker })}
                  className="px-3 py-2 rounded-lg text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                >
                  {stage.show_ticker ? (lang === 'ar' ? 'إخفاء' : 'Hide') : (lang === 'ar' ? 'إظهار' : 'Show')}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

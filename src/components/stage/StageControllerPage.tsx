import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Monitor,
  Pause,
  Play,
  Search,
  Sparkles,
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

const STAGE_MODES: Array<{ key: StageMode; ar: string; en: string }> = [
  { key: 'standby', ar: 'الترحيب الملكي', en: 'Royal Standby' },
  { key: 'countdown', ar: 'العد التنازلي', en: 'Countdown' },
  { key: 'spotlight', ar: 'تكريم الخريج', en: 'Graduate Spotlight' },
  { key: 'valedictorian', ar: 'أوائل الأقسام', en: 'Valedictorians' },
  { key: 'mosaic', ar: 'جدار الفسيفساء', en: 'Full Mosaic' },
  { key: 'faculty', ar: 'جدار الأساتذة', en: 'Faculty Wall' },
  { key: 'memories', ar: 'شريط الذكريات', en: 'Memories Reel' },
  { key: 'paused', ar: 'استراحة', en: 'Intermission' },
];

export const StageControllerPage: React.FC<StageControllerPageProps> = ({ onNavigateRoute }) => {
  const { state, lang, isRtl, setLang, sendStageCommand } = usePortal();
  const stage = state.stageLive;

  const [queueSearch, setQueueSearch] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [splitPreview, setSplitPreview] = useState(true);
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
        reveal_step: 1,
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

  // Auditorium Keyboard Shortcuts (ArrowRight, ArrowLeft, Space, S, P, B)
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
      {/* Top Operator Bar */}
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigateRoute('/')}
            className="font-display text-lg font-bold text-[var(--gold-400)] whitespace-nowrap cursor-pointer"
          >
            {state.settings.brand_mark}
          </button>
          <span className="text-xs text-[var(--text-muted)]">
            {lang === 'ar' ? 'وحدة التحكم المباشر للشاشة العملاقة' : 'Dual-Screen Auditorium Operator Deck'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSplitPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              splitPreview
                ? 'border-[var(--gold-400)] text-[var(--gold-300)] bg-[var(--bg-elevated)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'معاينة البروجكتور المدمجة' : 'Split Projector Monitor'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[var(--gold-400)]" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? (lang === 'ar' ? 'الصوت مفعّل' : 'Audio On') : (lang === 'ar' ? 'صامت' : 'Muted')}</span>
          </button>

          <a
            href="/stage"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gold-solid whitespace-nowrap"
          >
            <span>{lang === 'ar' ? 'فتح شاشة البروجكتور /stage' : 'Open Projector /stage'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={() => onNavigateRoute('/admin')}
            className="px-3 py-1.5 rounded-lg text-xs surface-elevated text-[var(--text-primary)] cursor-pointer"
          >
            {lang === 'ar' ? 'الإدارة' : 'Admin CMS'}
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

      {/* Main 3-Column Live Operator Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 p-5">
        {/* LEFT: Ordered Graduate Ceremony Queue */}
        <aside className="lg:col-span-3 surface-panel rounded-2xl flex flex-col max-h-[calc(100vh-110px)] overflow-hidden">
          <div className="p-4 border-b border-[var(--border-hairline)]">
            <div className="text-xs font-semibold text-[var(--gold-400)] mb-2">
              {lang === 'ar' ? 'ترتيب صعود الخريجين للمنصة' : 'Ordered Ceremony Queue'} ({roster.length})
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="search"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'بحث بالاسم أو الرقم...' : 'Search name or stage #...'}
                className="w-full ps-8 pe-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-400)]"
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
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-start transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--gold-400)]/15 border-s-2 border-[var(--gold-400)]'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <img
                    src={g.photo_url}
                    alt=""
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-mono-tabular text-[var(--gold-400)]">
                      #{g.stage_number} · {g.department_code}
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTER: Live Projector Monitor + Cue Controls */}
        <section className="lg:col-span-6 flex flex-col gap-5">
          {splitPreview && (
            <div className="aspect-[16/9] w-full">
              <StageDisplayPage embedded={true} />
            </div>
          )}

          {/* Primary Stage Transport Bar */}
          <div className="surface-panel rounded-2xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--text-muted)]">
                  {lang === 'ar' ? 'الخريج النشط على المنصة' : 'Active Graduate Cue'}
                </div>
                <div className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {activeGrad
                    ? `#${activeGrad.stage_number} · ${lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}`
                    : '—'}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => spotlightIndex(currentIdx - 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                  <span>{lang === 'ar' ? 'السابق' : 'Prev'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => spotlightIndex(currentIdx + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'الخريج التالي' : 'Next Graduate'}</span>
                  {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Multi-Step Theatrical Reveal + 3D Gold Burst */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[var(--text-muted)] me-1">
                  {lang === 'ar' ? 'خطوات الكشف:' : 'Reveal Step:'}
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
                      ? lang === 'ar' ? '١. الهوية' : '1. Identity'
                      : step === 2
                      ? lang === 'ar' ? '٢. المشروع' : '2. Capstone'
                      : lang === 'ar' ? '٣. الكامل' : '3. Full'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={triggerGoldBurst}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--gold-400)] text-[var(--gold-300)] hover:bg-[var(--gold-400)]/15 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إطلاق احتفال ذهبي 3D (B)' : 'Trigger 3D Gold Burst (B)'}</span>
              </button>
            </div>

            {/* 8 Stage Modes Switcher */}
            <div className="pt-4 border-t border-[var(--border-hairline)]">
              <div className="text-xs text-[var(--text-muted)] mb-2">
                {lang === 'ar' ? 'أوضاع شاشة المسرح' : 'Auditorium Stage Modes'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STAGE_MODES.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      if (soundEnabled) playStageChime();
                      sendStageCommand({ mode: m.key });
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      stage.mode === m.key
                        ? 'bg-gold-solid border-transparent font-semibold'
                        : 'surface-elevated border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lang === 'ar' ? m.ar : m.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Entrance Effect, Countdown, Palette & Lower-Third Ticker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-hairline)]">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'تأثير دخول GSAP' : 'GSAP Entrance Preset'}
                </label>
                <select
                  value={stage.entrance_effect}
                  onChange={(e) =>
                    sendStageCommand({ entrance_effect: e.target.value as AnimationPresetKey })
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                >
                  {ANIMATION_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {lang === 'ar' ? p.name_ar : p.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'تخصيص لوحة الألوان للبروجكتور' : 'Projector Palette Override'}
                </label>
                <select
                  value={stage.palette_override}
                  onChange={(e) =>
                    sendStageCommand({ palette_override: e.target.value as PaletteKey | '' })
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                >
                  <option value="">{lang === 'ar' ? 'نفس لوحة الموقع' : 'Match Site Palette'}</option>
                  {THEME_PALETTES.map((p) => (
                    <option key={p.key} value={p.key}>
                      {lang === 'ar' ? p.name_ar : p.name_en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Countdown + Ticker Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-4 border-t border-[var(--border-hairline)] items-end">
              <div className="sm:col-span-4 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={stage.countdown_minutes}
                  onChange={(e) => sendStageCommand({ countdown_minutes: Math.max(1, Number(e.target.value)) })}
                  className="w-16 px-2.5 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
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
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium surface-elevated cursor-pointer"
                >
                  {stage.countdown_running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{stage.countdown_running ? (lang === 'ar' ? 'إيقاف' : 'Stop') : (lang === 'ar' ? 'بدء العد' : 'Start')}</span>
                </button>
              </div>

              <div className="sm:col-span-8 flex items-center gap-2">
                <input
                  type="text"
                  value={tickerDraft}
                  onChange={(e) => setTickerDraft(e.target.value)}
                  placeholder={lang === 'ar' ? 'نص الشريط السفلي على المسرح...' : 'Lower-third ceremonial ticker text...'}
                  className="flex-1 px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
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
                  {lang === 'ar' ? 'تحديث الشريط' : 'Update Ticker'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT: One-Click Saved Scenes & Keyboard Shortcuts */}
        <aside className="lg:col-span-3 flex flex-col gap-5">
          <div className="surface-panel rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[var(--gold-400)] mb-1">
              {lang === 'ar' ? 'المشاهد المحفوظة (بنقرة واحدة)' : 'One-Click Saved Stage Scenes'}
            </div>
            {state.scenes.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  if (soundEnabled) playStageChime();
                  sendStageCommand({
                    mode: sc.target_mode,
                    entrance_effect: sc.entrance_effect,
                    banner_text_ar: sc.banner_ar,
                    banner_text_en: sc.banner_en,
                    ticker_text_ar: sc.ticker_ar,
                    ticker_text_en: sc.ticker_en,
                    particles_enabled: sc.gold_particles,
                  });
                }}
                className="w-full p-3 rounded-xl surface-elevated hover:border-[var(--border-strong)] transition-colors text-start cursor-pointer"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {lang === 'ar' ? sc.name_ar : sc.name_en}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5 font-mono-tabular">
                  {sc.target_mode} · {sc.entrance_effect}
                </div>
              </button>
            ))}
          </div>

          <div className="surface-panel rounded-2xl p-4 text-xs text-[var(--text-secondary)] space-y-2">
            <div className="font-semibold text-[var(--gold-400)]">
              {lang === 'ar' ? 'اختصارات لوحة المفاتيح' : 'Live Keyboard Shortcuts'}
            </div>
            <div className="flex justify-between">
              <span>→ / ←</span>
              <span>{lang === 'ar' ? 'التالي / السابق' : 'Next / Previous'}</span>
            </div>
            <div className="flex justify-between">
              <span>Space</span>
              <span>{lang === 'ar' ? 'تدرج الكشف 1→2→3' : 'Cycle Reveal 1→2→3'}</span>
            </div>
            <div className="flex justify-between">
              <span>S</span>
              <span>{lang === 'ar' ? 'شاشة الترحيب الملكية' : 'Royal Standby'}</span>
            </div>
            <div className="flex justify-between">
              <span>P</span>
              <span>{lang === 'ar' ? 'ستارة الاستراحة' : 'Intermission Pause'}</span>
            </div>
            <div className="flex justify-between">
              <span>B</span>
              <span>{lang === 'ar' ? 'احتفال ذهبي 3D' : '3D Gold Burst'}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

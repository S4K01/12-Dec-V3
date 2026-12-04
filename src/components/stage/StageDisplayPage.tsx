import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePortal } from '../../context/PortalContext';
import { THEME_PALETTES } from '../../data/seedData';
import { animateElementsWithPreset } from '../../lib/gsapMotion';
import { ProjectorStage3D } from '../three/ProjectorStage3D';
import { GraduateDossier } from '../showcase/GraduateDossier';

interface StageDisplayPageProps {
  embedded?: boolean;
}

export const StageDisplayPage: React.FC<StageDisplayPageProps> = ({ embedded = false }) => {
  const { state, lang, isRtl } = usePortal();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const stage = state.stageLive;

  const roster = useMemo(
    () =>
      state.graduates
        .filter((g) => g.is_visible)
        .sort((a, b) => a.display_order - b.display_order),
    [state.graduates]
  );

  const activeGrad = useMemo(() => {
    return (
      roster.find((g) => g.id === stage.active_graduate_id) ||
      roster[stage.active_order_index] ||
      roster[0] ||
      null
    );
  }, [roster, stage.active_graduate_id, stage.active_order_index]);

  const valedictorians = useMemo(() => roster.filter((g) => g.is_valedictorian), [roster]);
  const visibleFaculty = useMemo(
    () => state.faculty.filter((f) => f.is_visible).sort((a, b) => a.display_order - b.display_order),
    [state.faculty]
  );
  const visibleMemories = useMemo(
    () => state.memories.filter((m) => m.is_visible).sort((a, b) => a.display_order - b.display_order),
    [state.memories]
  );

  // Live Countdown Clock
  const [countdownText, setCountdownText] = useState('15:00');
  useEffect(() => {
    const updateClock = () => {
      const totalSec = Math.max(1, (stage.countdown_minutes || 15) * 60);
      if (stage.countdown_running && stage.countdown_started_at) {
        const elapsed = Math.floor((Date.now() - stage.countdown_started_at) / 1000);
        const left = Math.max(0, totalSec - elapsed);
        const mm = String(Math.floor(left / 60)).padStart(2, '0');
        const ss = String(left % 60).padStart(2, '0');
        setCountdownText(`${mm}:${ss}`);
      } else {
        const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
        setCountdownText(`${mm}:00`);
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 500);
    return () => window.clearInterval(id);
  }, [stage.countdown_minutes, stage.countdown_running, stage.countdown_started_at]);

  // Animate stage transition whenever mode, active graduate, or reveal step changes
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const targets = el.querySelectorAll('[data-stage-anim]');
    if (!targets.length) return;
    const tween = animateElementsWithPreset(targets, stage.entrance_effect || 'spotlight_zoom', {
      durationMs: 820,
      staggerMs: 70,
      isRtl,
    });
    return () => {
      tween?.kill();
    };
  }, [stage.mode, stage.active_graduate_id, stage.reveal_step, stage.entrance_effect, isRtl]);

  const effectivePaletteKey = stage.palette_override || state.settings.active_palette;
  const paletteInfo = THEME_PALETTES.find((p) => p.key === effectivePaletteKey) || THEME_PALETTES[0];

  const handleToggleFullscreen = () => {
    if (embedded) return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const bannerTitle =
    lang === 'ar'
      ? stage.banner_text_ar || state.settings.ceremony_title_ar
      : stage.banner_text_en || state.settings.ceremony_title_en;

  const tickerText = lang === 'ar' ? stage.ticker_text_ar : stage.ticker_text_en;

  return (
    <div
      onDoubleClick={handleToggleFullscreen}
      data-palette={effectivePaletteKey}
      className={`relative overflow-hidden select-none flex flex-col justify-between ${
        embedded ? 'w-full h-full min-h-[420px] rounded-2xl border border-[var(--border-strong)]' : 'fixed inset-0 w-screen h-screen'
      }`}
      style={{ backgroundColor: paletteInfo.canvas, color: '#F9F7F2' }}
    >
      {/* Fullscreen Three.js 3D Stage Backdrop (Volumetric beams, dust, orbital crest, 3D confetti) */}
      {!embedded && (
        <ProjectorStage3D
          mode={stage.mode}
          particlesEnabled={stage.particles_enabled}
          burstSeq={stage.celebration_burst_seq}
          accentHex={paletteInfo.accent}
        />
      )}

      {/* Subtle Architectural Stage Frame Hairline */}
      <div
        className="pointer-events-none absolute inset-4 rounded-xl border border-white/10 z-10"
        aria-hidden="true"
      />

      {/* Primary Stage Content Canvas */}
      <div
        ref={contentRef}
        className={`relative z-20 flex-1 flex items-center justify-center ${
          embedded ? 'p-6' : 'p-10 lg:p-16'
        }`}
      >
        {/* MODE 1: ROYAL STANDBY */}
        {stage.mode === 'standby' && (
          <div className="text-center max-w-4xl mx-auto">
            {stage.show_standby_logo && (
              <div
                data-stage-anim
                className="mx-auto mb-6 rounded-full border border-[#D4AF37]/50 bg-black/45 flex items-center justify-center"
                style={{ width: embedded ? 92 : 168, height: embedded ? 92 : 168 }}
              >
                <img
                  src={state.settings.standby_logo_url || '/assets/demo/emblem-12dec.svg'}
                  alt={state.settings.brand_mark}
                  className="w-2/3 h-2/3 object-contain"
                />
              </div>
            )}
            <div data-stage-anim className="text-xs sm:text-sm tracking-widest uppercase text-[#D4AF37] mb-3">
              {lang === 'ar' ? state.settings.university_ar : state.settings.university_en}
            </div>
            <h1
              data-stage-anim
              className={`font-display font-bold leading-tight text-white mb-4 ${
                embedded ? 'text-2xl' : 'text-4xl sm:text-6xl xl:text-7xl'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {bannerTitle}
            </h1>
            <p data-stage-anim className="text-sm sm:text-xl text-[#B4BDD0]">
              {lang === 'ar' ? state.settings.college_ar : state.settings.college_en} ·{' '}
              {lang === 'ar' ? state.settings.ceremony_date_ar : state.settings.ceremony_date_en}
            </p>
          </div>
        )}

        {/* MODE 2: LIVE CEREMONY COUNTDOWN */}
        {stage.mode === 'countdown' && (
          <div className="text-center max-w-4xl mx-auto">
            <div data-stage-anim className="text-sm tracking-widest text-[#D4AF37] mb-3">
              {lang === 'ar' ? state.settings.college_ar : state.settings.college_en}
            </div>
            <h1
              data-stage-anim
              className={`font-display font-bold text-white mb-6 ${
                embedded ? 'text-xl' : 'text-3xl sm:text-5xl'
              }`}
            >
              {bannerTitle}
            </h1>
            <div
              data-stage-anim
              className={`font-mono-tabular font-bold tracking-wider px-10 py-6 rounded-2xl border border-[#D4AF37]/45 bg-black/55 inline-block text-[#FAF0CA] ${
                embedded ? 'text-5xl' : 'text-7xl sm:text-9xl'
              }`}
            >
              {countdownText}
            </div>
            <p data-stage-anim className="mt-6 text-sm sm:text-lg text-[#B4BDD0]">
              {lang === 'ar' ? state.settings.venue_ar : state.settings.venue_en}
            </p>
          </div>
        )}

        {/* MODE 3: INDIVIDUAL GRADUATE STAGE SPOTLIGHT (MULTI-STEP REVEAL) */}
        {stage.mode === 'spotlight' && activeGrad && (
          <div
            className={`w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${
              embedded ? 'scale-95' : ''
            }`}
          >
            <div
              data-stage-anim
              className="lg:col-span-5 relative rounded-2xl overflow-hidden border-2 border-[#D4AF37]/60 bg-[#0D1018] shadow-2xl aspect-[4/5] max-h-[72vh] mx-auto w-full"
            >
              <img
                src={activeGrad.photo_url}
                alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                className="w-full h-full object-cover"
                style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute bottom-5 inset-x-6 flex items-center justify-between text-xs sm:text-sm font-mono-tabular text-[#F4DF96]">
                <span>STAGE #{activeGrad.stage_number}</span>
                <span>{activeGrad.department_code}</span>
              </div>
            </div>

            <div
              data-stage-anim
              className="lg:col-span-7 bg-black/55 border border-white/10 rounded-2xl p-6 sm:p-10"
            >
              <GraduateDossier
                graduate={activeGrad}
                blocks={state.section2Blocks}
                customFields={state.section2Fields}
                departments={state.departments}
                lang={lang}
                isRtl={isRtl}
                accentColor={paletteInfo.accent}
                textScale={embedded ? 0.88 : 1.08}
                visiblePhotosLimit={state.settings.sec2_visible_photos}
                transitionMs={650}
                hidePortraitBlock={true}
                revealStep={stage.reveal_step}
              />
            </div>
          </div>
        )}

        {/* MODE 4: VALEDICTORIANS & FIRST-CLASS HONORS */}
        {stage.mode === 'valedictorian' && (
          <div className="w-full max-w-7xl mx-auto">
            <div data-stage-anim className="text-center mb-8">
              <div className="text-xs sm:text-sm text-[#D4AF37] mb-1">
                {state.settings.brand_mark} · {state.settings.class_year}
              </div>
              <h1 className={`font-display font-bold text-white ${embedded ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}>
                {lang === 'ar' ? 'أوائل دفعة ١٢ ديسمبر والأقسام العلمية' : 'Class Valedictorians & Department Firsts'}
              </h1>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
              {valedictorians.slice(0, 6).map((v) => (
                <div
                  key={v.id}
                  data-stage-anim
                  className="flex items-center gap-4 p-4 rounded-xl bg-black/60 border border-[#D4AF37]/45"
                >
                  <img
                    src={v.photo_url}
                    alt=""
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-[#D4AF37]/50"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono-tabular text-[#D4AF37]">
                      {v.department_code} · GPA {v.gpa_value.toFixed(2)}
                    </div>
                    <div className="font-display font-bold text-lg text-white truncate">
                      {lang === 'ar' ? v.full_name_ar : v.full_name_en}
                    </div>
                    <div className="text-xs text-[#B4BDD0] truncate">
                      {lang === 'ar' ? v.project_title_ar : v.project_title_en}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 5: FULL CLASS MOSAIC WALL */}
        {stage.mode === 'mosaic' && (
          <div className="w-full max-w-[92vw] mx-auto">
            <div data-stage-anim className="text-center mb-6">
              <h1 className={`font-display font-bold text-white ${embedded ? 'text-xl' : 'text-3xl sm:text-4xl'}`}>
                {bannerTitle}
              </h1>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-12 gap-2.5">
              {roster.slice(0, 48).map((g) => (
                <div
                  key={g.id}
                  data-stage-anim
                  className="aspect-[4/5] rounded-lg overflow-hidden border border-white/15 relative"
                >
                  <img
                    src={g.photo_url}
                    alt=""
                    className="w-full h-full object-cover"
                    style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-1.5">
                    <div className="text-[9px] text-white truncate font-medium">
                      {lang === 'ar' ? g.full_name_ar.split(' ')[0] : g.full_name_en.split(' ')[0]}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 6: FACULTY APPRECIATION WALL */}
        {stage.mode === 'faculty' && (
          <div className="w-full max-w-7xl mx-auto">
            <div data-stage-anim className="text-center mb-8">
              <div className="text-xs sm:text-sm text-[#D4AF37] mb-1">
                {lang === 'ar' ? state.settings.college_ar : state.settings.college_en}
              </div>
              <h1 className={`font-display font-bold text-white ${embedded ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}>
                {lang === 'ar' ? 'تقدير وعرفان لأساتذتنا ودكاترتنا الكرام' : 'In Deep Gratitude to Our Esteemed Faculty'}
              </h1>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {visibleFaculty.slice(0, 8).map((f) => (
                <div
                  key={f.id}
                  data-stage-anim
                  className="rounded-xl overflow-hidden bg-black/60 border border-white/15"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img src={f.photo_url} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-[#D4AF37] truncate">
                      {lang === 'ar' ? f.academic_title_ar : f.academic_title_en}
                    </div>
                    <div className="font-display font-bold text-sm text-white truncate">
                      {lang === 'ar' ? f.full_name_ar : f.full_name_en}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 7: CLASS JOURNEY MEMORIES REEL */}
        {stage.mode === 'memories' && (
          <div className="w-full max-w-7xl mx-auto">
            <div data-stage-anim className="text-center mb-8">
              <h1 className={`font-display font-bold text-white ${embedded ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}>
                {lang === 'ar' ? 'أربع سنوات من الإبداع والذكريات' : 'Four Unforgettable Years Together'}
              </h1>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleMemories.slice(0, 6).map((m) => (
                <div
                  key={m.id}
                  data-stage-anim
                  className="rounded-xl overflow-hidden bg-black/65 border border-white/15"
                >
                  <div className="aspect-[16/9] overflow-hidden relative">
                    <img src={m.photo_url} alt="" className="w-full h-full object-cover" />
                    <div className="absolute bottom-2 start-3 text-xs font-mono-tabular text-[#F4DF96]">
                      {m.year_label}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="font-bold text-sm text-white">
                      {lang === 'ar' ? m.title_ar : m.title_en}
                    </div>
                    <div className="text-xs text-[#B4BDD0] mt-1 line-clamp-2">
                      {lang === 'ar' ? m.story_ar : m.story_en}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 8: INTERMISSION PAUSED CURTAIN */}
        {stage.mode === 'paused' && (
          <div className="text-center max-w-3xl mx-auto">
            <div data-stage-anim className="text-xs tracking-[0.28em] text-[#D4AF37] uppercase mb-3">
              {lang === 'ar' ? 'استراحة قصيرة' : 'INTERMISSION'}
            </div>
            <h1
              data-stage-anim
              className={`font-display font-bold text-white mb-4 ${
                embedded ? 'text-4xl' : 'text-6xl sm:text-8xl'
              }`}
            >
              {state.settings.brand_mark}
            </h1>
            <p data-stage-anim className="text-base sm:text-xl text-[#B4BDD0]">
              {lang === 'ar' ? state.settings.venue_ar : state.settings.venue_en}
            </p>
          </div>
        )}
      </div>

      {/* Ceremonial Lower-Third Ticker */}
      {stage.show_ticker && tickerText && (
        <div className="relative z-20 mx-6 mb-5 px-5 py-3 rounded-xl bg-black/70 border border-[#D4AF37]/35 flex items-center gap-4 overflow-hidden">
          <span className="font-mono-tabular font-bold text-xs text-[#D4AF37] whitespace-nowrap shrink-0">
            {state.settings.brand_mark}
          </span>
          <span className="text-xs sm:text-sm text-[#F9F7F2] truncate">{tickerText}</span>
        </div>
      )}
    </div>
  );
};

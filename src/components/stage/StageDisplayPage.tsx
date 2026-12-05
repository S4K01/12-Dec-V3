import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePortal } from '../../context/PortalContext';
import { THEME_PALETTES } from '../../data/seedData';
import { animateElementsWithPreset } from '../../lib/gsapMotion';
import { EDITORIAL_MEDIA, resolveMemoryPhoto } from '../../lib/editorialMedia';
import { ProjectorStage3D } from '../three/ProjectorStage3D';
import { GraduateDossier } from '../showcase/GraduateDossier';

interface StageDisplayPageProps {
  embedded?: boolean;
}

const SLIDE_INTERVAL_MS = 6000;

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
  const [countdownFinished, setCountdownFinished] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const totalSec = Math.max(1, (stage.countdown_minutes || 15) * 60);
      if (stage.countdown_running && stage.countdown_started_at) {
        const elapsed = Math.floor((Date.now() - stage.countdown_started_at) / 1000);
        const left = Math.max(0, totalSec - elapsed);
        const mm = String(Math.floor(left / 60)).padStart(2, '0');
        const ss = String(left % 60).padStart(2, '0');
        setCountdownText(`${mm}:${ss}`);
        setCountdownFinished(left === 0);
      } else {
        const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
        setCountdownText(`${mm}:00`);
        setCountdownFinished(false);
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 500);
    return () => window.clearInterval(id);
  }, [stage.countdown_minutes, stage.countdown_running, stage.countdown_started_at]);

  // Auto-advancing Memory Slides during Countdown & Memories modes
  const [slideIndex, setSlideIndex] = useState(0);
  useEffect(() => {
    if (visibleMemories.length <= 1) {
      setSlideIndex(0);
      return;
    }
    if (stage.mode !== 'countdown' && stage.mode !== 'memories') return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % visibleMemories.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [stage.mode, visibleMemories.length]);

  const safeSlideIdx = visibleMemories.length > 0 ? slideIndex % visibleMemories.length : 0;
  const activeSlide = visibleMemories[safeSlideIdx] || null;

  // Animate stage transition whenever mode, active graduate, or reveal step changes
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const targets = el.querySelectorAll('[data-stage-anim]');
    if (!targets.length) return;
    const tween = animateElementsWithPreset(targets, stage.entrance_effect || 'spotlight_zoom', {
      durationMs: 780,
      staggerMs: 60,
      isRtl,
    });
    return () => {
      tween?.kill();
    };
  }, [stage.mode, stage.active_graduate_id, stage.reveal_step, stage.entrance_effect, isRtl]);

  const effectivePaletteKey = stage.palette_override || state.settings.active_palette;
  const paletteInfo = THEME_PALETTES.find((p) => p.key === effectivePaletteKey) || THEME_PALETTES[0];
  const isLightPalette = paletteInfo.mode === 'light';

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

  // Dynamic mosaic columns tuned for ~23 students on big 1080p/4K/Ultrawide screens
  const mosaicColsClass =
    roster.length <= 12
      ? 'grid-cols-4 sm:grid-cols-6'
      : roster.length <= 24
      ? 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-8'
      : 'grid-cols-6 sm:grid-cols-8 lg:grid-cols-10';

  const isSlideshowMode = (stage.mode === 'countdown' || stage.mode === 'memories') && visibleMemories.length > 0;

  return (
    <div
      onDoubleClick={handleToggleFullscreen}
      data-palette={effectivePaletteKey}
      className={`relative overflow-hidden select-none flex flex-col justify-between ${
        embedded
          ? 'w-full h-full min-h-[380px] rounded-xl border border-[var(--border-strong)]'
          : 'fixed inset-0 w-screen h-screen'
      }`}
      style={{
        backgroundColor: isSlideshowMode ? '#06070B' : paletteInfo.canvas,
        color: isSlideshowMode ? '#F9F7F2' : isLightPalette ? '#14171F' : '#F9F7F2',
      }}
    >
      {/* BACKGROUND LAYER: Fullscreen Memory Crossfade Slideshow during Countdown / Memories */}
      {isSlideshowMode ? (
        <div className="pointer-events-none absolute inset-0 z-0">
          {visibleMemories.map((mem, idx) => {
            const isActive = idx === safeSlideIdx;
            return (
              <div
                key={mem.id}
                className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
                style={{ opacity: isActive ? 1 : 0 }}
              >
                <img
                  src={resolveMemoryPhoto(mem.photo_url, idx)}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-[6000ms] ease-out"
                  style={{ transform: isActive ? 'scale(1.06)' : 'scale(1.0)' }}
                />
              </div>
            );
          })}
          {/* Deep cinema readability veil so both the slide and the countdown timer look crisp */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(5,6,10,0.68) 0%, rgba(5,6,10,0.34) 44%, rgba(5,6,10,0.88) 100%)',
            }}
          />
        </div>
      ) : (
        <>
          <img
            src={EDITORIAL_MEDIA.auditoriumHall}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 ${
              isLightPalette ? 'opacity-10' : 'opacity-25'
            }`}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isLightPalette
                ? 'radial-gradient(ellipse 80% 70% at 50% 42%, rgba(250,247,242,0.55) 0%, rgba(250,247,242,0.92) 85%)'
                : 'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(0,0,0,0.28) 0%, rgba(5,6,10,0.86) 80%)',
            }}
          />
        </>
      )}

      {/* Fullscreen Three.js 3D Stage Backdrop (Volumetric beams, dust, orbital crest, 3D confetti) */}
      {!embedded && (
        <ProjectorStage3D
          mode={stage.mode}
          particlesEnabled={stage.particles_enabled}
          burstSeq={stage.celebration_burst_seq}
          accentHex={paletteInfo.accent}
        />
      )}

      {/* Subtle Stage Frame Corner Marks */}
      <div
        className={`pointer-events-none absolute inset-4 cinema-frame-corners border z-10 ${
          isLightPalette && !isSlideshowMode ? 'border-black/10' : 'border-white/[0.09]'
        }`}
        aria-hidden="true"
      />

      {/* PRIMARY STAGE CONTENT CANVAS */}
      <div
        ref={contentRef}
        className={`relative z-20 flex-1 flex items-center justify-center ${
          embedded ? 'p-5' : 'p-8 lg:p-14 xl:p-16'
        }`}
      >
        {/* MODE 1: STANDBY */}
        {stage.mode === 'standby' && (
          <div className="text-center max-w-5xl mx-auto">
            {stage.show_standby_logo && (
              <div
                data-stage-anim
                className="mx-auto mb-7 rounded-full border bg-black/45 backdrop-blur-sm flex items-center justify-center shadow-2xl"
                style={{
                  width: embedded ? 80 : 156,
                  height: embedded ? 80 : 156,
                  borderColor: `${paletteInfo.accent}88`,
                }}
              >
                <img
                  src={state.settings.standby_logo_url || '/assets/demo/emblem-12dec.svg'}
                  alt={state.settings.brand_mark}
                  className="w-2/3 h-2/3 object-contain"
                />
              </div>
            )}
            <div
              data-stage-anim
              className="text-xs sm:text-sm tracking-[0.22em] mb-4 font-semibold"
              style={{ color: paletteInfo.accent }}
            >
              {lang === 'ar' ? state.settings.university_ar : state.settings.university_en}
            </div>
            <h1
              data-stage-anim
              className={`font-display font-bold leading-[1.08] mb-5 ${
                embedded ? 'text-2xl' : 'text-5xl sm:text-6xl xl:text-7xl'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {bannerTitle}
            </h1>
            <div data-stage-anim className="gold-hairline-rule w-48 mx-auto my-5" />
            <p
              data-stage-anim
              className={`text-sm sm:text-xl ${isLightPalette ? 'text-[#4B5563]' : 'text-[#D0D7E5]'}`}
            >
              {lang === 'ar' ? state.settings.college_ar : state.settings.college_en} ·{' '}
              {lang === 'ar' ? state.settings.ceremony_date_ar : state.settings.ceremony_date_en}
            </p>
          </div>
        )}

        {/* MODE 2: LIVE COUNTDOWN + AUTO-ADVANCING CLASS MEMORY SLIDES */}
        {stage.mode === 'countdown' && (
          <div className="w-full h-full flex flex-col justify-between max-w-7xl mx-auto">
            {/* Top Bar: Brand + Live Countdown Pill */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div data-stage-anim>
                <div
                  className="text-xs sm:text-sm font-mono-tabular tracking-[0.2em] font-semibold"
                  style={{ color: paletteInfo.accent }}
                >
                  {state.settings.brand_mark} · {lang === 'ar' ? state.settings.college_ar : state.settings.college_en}
                </div>
                <div className={`font-display font-bold text-white mt-1 ${embedded ? 'text-lg' : 'text-2xl sm:text-3xl'}`}>
                  {bannerTitle}
                </div>
              </div>

              {/* Prominent Countdown Timer Box */}
              <div
                data-stage-anim
                className={`rounded-2xl bg-black/65 backdrop-blur-md border text-center ${
                  embedded ? 'px-5 py-2.5' : 'px-8 py-4'
                }`}
                style={{ borderColor: `${paletteInfo.accent}88` }}
              >
                <div className="text-[10px] sm:text-xs tracking-wider text-white/75 mb-1">
                  {countdownFinished
                    ? lang === 'ar' ? 'الحفل يبدأ الآن' : 'Starting Now'
                    : lang === 'ar' ? 'يبدأ الحفل خلال' : 'Ceremony Begins In'}
                </div>
                <div
                  className={`font-mono-tabular font-bold tracking-wider leading-none ${
                    embedded ? 'text-3xl' : 'text-5xl sm:text-7xl'
                  }`}
                  style={{ color: '#FAF0CA' }}
                >
                  {countdownText}
                </div>
              </div>
            </div>

            {/* Bottom Caption for Currently Playing Memory Slide */}
            {activeSlide ? (
              <div className="mt-auto pt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div className="max-w-3xl">
                  <div className="flex items-center gap-3 text-xs sm:text-sm font-mono-tabular mb-2">
                    <span
                      className="font-bold tracking-wider"
                      style={{ color: activeSlide.accent_color || paletteInfo.accent }}
                    >
                      {activeSlide.year_label}
                    </span>
                    <span className="text-white/40">·</span>
                    <span className="text-white/80">
                      {lang === 'ar' ? activeSlide.badge_ar : activeSlide.badge_en}
                    </span>
                  </div>
                  <h2
                    className={`font-display font-bold text-white leading-tight ${
                      embedded ? 'text-xl' : 'text-3xl sm:text-5xl'
                    }`}
                  >
                    {lang === 'ar' ? activeSlide.title_ar : activeSlide.title_en}
                  </h2>
                  <p
                    className={`text-white/85 mt-2 leading-relaxed ${
                      embedded ? 'text-xs' : 'text-sm sm:text-lg'
                    }`}
                  >
                    {lang === 'ar' ? activeSlide.story_ar : activeSlide.story_en}
                  </p>
                </div>

                {/* Slide Indicator Dots */}
                <div className="flex items-center gap-2 shrink-0">
                  {visibleMemories.map((m, i) => (
                    <span
                      key={m.id}
                      className="h-1.5 rounded-full transition-all duration-500"
                      style={{
                        width: i === safeSlideIdx ? (embedded ? 24 : 36) : 10,
                        backgroundColor: i === safeSlideIdx ? paletteInfo.accent : 'rgba(255,255,255,0.3)',
                      }}
                    />
                  ))}
                  <span className="ms-2 text-xs font-mono-tabular text-white/70">
                    {String(safeSlideIdx + 1).padStart(2, '0')} / {String(visibleMemories.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="my-auto text-center">
                <p className="text-base sm:text-xl text-white/75">
                  {lang === 'ar' ? state.settings.venue_ar : state.settings.venue_en}
                </p>
              </div>
            )}
          </div>
        )}

        {/* MODE 3: INDIVIDUAL GRADUATE STAGE SPOTLIGHT */}
        {stage.mode === 'spotlight' && activeGrad && (
          <div
            className={`w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-14 items-center ${
              embedded ? 'scale-95' : ''
            }`}
          >
            <div
              data-stage-anim
              className="lg:col-span-5 relative cinema-frame-corners rounded-2xl overflow-hidden border bg-[#06070B] shadow-2xl aspect-[4/5] max-h-[76vh] mx-auto w-full"
              style={{ borderColor: `${paletteInfo.accent}99` }}
            >
              <img
                src={activeGrad.photo_url}
                alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute bottom-6 inset-x-7 flex items-center justify-between text-xs sm:text-sm font-mono-tabular text-[#F4DF96]">
                <span>#{activeGrad.stage_number}</span>
                <span>{activeGrad.department_code}</span>
              </div>
            </div>

            <div
              data-stage-anim
              className={`lg:col-span-7 backdrop-blur-md border-y px-7 py-7 sm:px-10 sm:py-9 rounded-2xl ${
                isLightPalette ? 'bg-white/80' : 'bg-[#06070B]/70'
              }`}
              style={{ borderColor: `${paletteInfo.accent}55` }}
            >
              <GraduateDossier
                graduate={activeGrad}
                blocks={state.section2Blocks}
                customFields={state.section2Fields}
                departments={state.departments}
                lang={lang}
                isRtl={isRtl}
                accentColor={paletteInfo.accent}
                textScale={embedded ? 0.84 : 1.08}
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
            <div data-stage-anim className="text-center mb-10">
              <div
                className="text-xs sm:text-sm tracking-[0.2em] mb-2 font-semibold"
                style={{ color: paletteInfo.accent }}
              >
                {state.settings.brand_mark} · CLASS OF {state.settings.class_year}
              </div>
              <h1 className={`font-display font-bold ${embedded ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}>
                {lang === 'ar' ? 'أوائل دفعة ' + settingsYear(state.settings.class_year) : 'Top Graduates & Valedictorians'}
              </h1>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
              {valedictorians.slice(0, 6).map((v) => (
                <div
                  key={v.id}
                  data-stage-anim
                  className={`flex items-center gap-4 pt-5 border-t backdrop-blur-sm p-4 rounded-xl ${
                    isLightPalette ? 'bg-white/85 shadow-sm' : 'bg-black/45'
                  }`}
                  style={{ borderColor: `${paletteInfo.accent}88` }}
                >
                  <img
                    src={v.photo_url}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-20 h-24 rounded-lg object-cover shrink-0 border"
                    style={{
                      borderColor: `${paletteInfo.accent}80`,
                      objectPosition: `${v.focal_x}% ${v.focal_y}%`,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono-tabular font-semibold" style={{ color: paletteInfo.accent }}>
                      {v.department_code} · GPA {v.gpa_value.toFixed(2)}
                    </div>
                    <div className="font-display font-bold text-lg truncate mt-0.5">
                      {lang === 'ar' ? v.full_name_ar : v.full_name_en}
                    </div>
                    <div
                      className={`text-xs truncate mt-0.5 ${isLightPalette ? 'text-[#525A69]' : 'text-[#B4BDD0]'}`}
                    >
                      {lang === 'ar' ? v.project_title_ar : v.project_title_en}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 5: FULL CLASS MOSAIC WALL (Optimized for 23 Students on 1080p / 4K / Ultrawide) */}
        {stage.mode === 'mosaic' && (
          <div className="w-full max-w-[94vw] mx-auto">
            <div data-stage-anim className="text-center mb-6">
              <h1 className={`font-display font-bold ${embedded ? 'text-xl' : 'text-3xl sm:text-4xl'}`}>
                {bannerTitle}
              </h1>
            </div>
            <div className={`grid ${mosaicColsClass} gap-3`}>
              {roster.map((g) => (
                <div
                  key={g.id}
                  data-stage-anim
                  className="aspect-[4/5] rounded-xl overflow-hidden border border-white/15 relative bg-[#06070B]"
                >
                  <img
                    src={g.photo_url}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2">
                    <div className="text-[11px] text-white truncate font-semibold">
                      {lang === 'ar' ? g.full_name_ar.split(' ').slice(0, 2).join(' ') : g.full_name_en.split(' ')[0]}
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
            <div data-stage-anim className="text-center mb-10">
              <div
                className="text-xs sm:text-sm tracking-[0.2em] mb-2 font-semibold"
                style={{ color: paletteInfo.accent }}
              >
                {lang === 'ar' ? state.settings.college_ar : state.settings.college_en}
              </div>
              <h1 className={`font-display font-bold ${embedded ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}>
                {lang === 'ar' ? 'شكر وتقدير لأساتذتنا ودكاترتنا' : 'In Gratitude to Our Faculty'}
              </h1>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {visibleFaculty.slice(0, 8).map((f) => (
                <div
                  key={f.id}
                  data-stage-anim
                  className={`rounded-xl overflow-hidden backdrop-blur-sm border ${
                    isLightPalette ? 'bg-white/85 border-black/10 shadow-sm' : 'bg-black/55 border-white/12'
                  }`}
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={f.photo_url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      style={{ objectPosition: `${f.focal_x}% ${f.focal_y}%` }}
                    />
                  </div>
                  <div className="p-3.5">
                    <div className="text-[11px] font-medium truncate" style={{ color: paletteInfo.accent }}>
                      {lang === 'ar' ? f.academic_title_ar : f.academic_title_en}
                    </div>
                    <div className="font-display font-bold text-base truncate mt-0.5">
                      {lang === 'ar' ? f.full_name_ar : f.full_name_en}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 7: FULLSCREEN MEMORIES SLIDESHOW (WITHOUT COUNTDOWN CLOCK) */}
        {stage.mode === 'memories' && activeSlide && (
          <div className="w-full h-full flex flex-col justify-end max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="max-w-3xl">
                <div className="flex items-center gap-3 text-xs sm:text-sm font-mono-tabular mb-2">
                  <span
                    className="font-bold tracking-wider"
                    style={{ color: activeSlide.accent_color || paletteInfo.accent }}
                  >
                    {activeSlide.year_label}
                  </span>
                  <span className="text-white/40">·</span>
                  <span className="text-white/80">
                    {lang === 'ar' ? activeSlide.badge_ar : activeSlide.badge_en}
                  </span>
                </div>
                <h1
                  className={`font-display font-bold text-white leading-tight ${
                    embedded ? 'text-2xl' : 'text-4xl sm:text-6xl'
                  }`}
                >
                  {lang === 'ar' ? activeSlide.title_ar : activeSlide.title_en}
                </h1>
                <p className={`text-white/85 mt-3 leading-relaxed ${embedded ? 'text-xs' : 'text-base sm:text-xl'}`}>
                  {lang === 'ar' ? activeSlide.story_ar : activeSlide.story_en}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {visibleMemories.map((m, i) => (
                  <span
                    key={m.id}
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{
                      width: i === safeSlideIdx ? 36 : 10,
                      backgroundColor: i === safeSlideIdx ? paletteInfo.accent : 'rgba(255,255,255,0.3)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODE 8: INTERMISSION PAUSED CURTAIN */}
        {stage.mode === 'paused' && (
          <div className="text-center max-w-3xl mx-auto">
            <div
              data-stage-anim
              className="text-xs tracking-[0.3em] mb-4 font-semibold"
              style={{ color: paletteInfo.accent }}
            >
              {lang === 'ar' ? 'استراحة قصيرة' : 'INTERMISSION'}
            </div>
            <h1
              data-stage-anim
              className={`font-display font-bold mb-5 ${embedded ? 'text-4xl' : 'text-7xl sm:text-8xl'}`}
            >
              {state.settings.brand_mark}
            </h1>
            <div data-stage-anim className="gold-hairline-rule w-40 mx-auto my-5" />
            <p
              data-stage-anim
              className={`text-base sm:text-xl ${isLightPalette ? 'text-[#525A69]' : 'text-[#B4BDD0]'}`}
            >
              {lang === 'ar' ? state.settings.venue_ar : state.settings.venue_en}
            </p>
          </div>
        )}
      </div>

      {/* Broadcast Lower-Third Ticker */}
      {stage.show_ticker && tickerText && (
        <div
          className={`relative z-20 mx-8 mb-5 px-6 py-3 border-y backdrop-blur-md flex items-center gap-5 overflow-hidden ${
            isLightPalette && !isSlideshowMode ? 'bg-white/80 text-[#14171F]' : 'bg-black/65 text-[#F9F7F2]'
          }`}
          style={{ borderColor: `${paletteInfo.accent}55` }}
        >
          <span
            className="font-mono-tabular font-bold text-xs tracking-widest whitespace-nowrap shrink-0"
            style={{ color: paletteInfo.accent }}
          >
            {state.settings.brand_mark}
          </span>
          <span
            className="w-[1px] h-3.5 shrink-0"
            style={{ backgroundColor: `${paletteInfo.accent}66` }}
            aria-hidden="true"
          />
          <span className="text-xs sm:text-sm truncate">{tickerText}</span>
        </div>
      )}
    </div>
  );
};

function settingsYear(y: string) {
  return y || '2026';
}

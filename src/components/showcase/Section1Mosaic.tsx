import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, Search, X } from 'lucide-react';
import type {
  AnimationZoneConfig,
  Department,
  Graduate,
  Lang,
  PaletteKey,
  SiteSettings,
} from '../../types';
import { THEME_PALETTES } from '../../data/seedData';
import { computeBalancedMosaic } from '../../lib/mosaicMath';
import { animateElementsWithPreset, animateZoneOnScroll } from '../../lib/gsapMotion';
import { EDITORIAL_MEDIA } from '../../lib/editorialMedia';
import { HeroMonolith3D } from '../three/HeroMonolith3D';

interface Section1MosaicProps {
  settings: SiteSettings;
  departments: Department[];
  graduates: Graduate[];
  facultyCount: number;
  lang: Lang;
  isRtl: boolean;
  heroZone?: AnimationZoneConfig;
  mosaicZone?: AnimationZoneConfig;
  onSelectLang: (lang: Lang) => void;
  onSelectPalette: (palette: PaletteKey) => void;
  onJumpToStageGraduate: (gradId: number) => void;
  onNavigateRoute: (path: string) => void;
}

export const Section1Mosaic: React.FC<Section1MosaicProps> = ({
  settings,
  departments,
  graduates,
  facultyCount,
  lang,
  isRtl,
  heroZone,
  mosaicZone,
  onSelectLang,
  onSelectPalette,
  onJumpToStageGraduate,
  onNavigateRoute,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(1280);
  const [activeDept, setActiveDept] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedBatches, setExpandedBatches] = useState(0);
  const [modalGraduate, setModalGraduate] = useState<Graduate | null>(null);

  const visibleRoster = useMemo(
    () =>
      graduates
        .filter((g) => g.is_visible)
        .sort((a, b) => a.display_order - b.display_order),
    [graduates]
  );

  const filteredGraduates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleRoster.filter((g) => {
      if (activeDept === 'HONORS' && !g.is_valedictorian && g.gpa_value < 3.85) return false;
      if (activeDept !== 'ALL' && activeDept !== 'HONORS' && g.department_code !== activeDept) return false;
      if (!q) return true;
      return (
        g.full_name_ar.toLowerCase().includes(q) ||
        g.full_name_en.toLowerCase().includes(q) ||
        g.stage_number.toLowerCase().includes(q) ||
        g.department_code.toLowerCase().includes(q) ||
        g.project_title_ar.toLowerCase().includes(q) ||
        g.project_title_en.toLowerCase().includes(q)
      );
    });
  }, [visibleRoster, activeDept, searchQuery]);

  useEffect(() => {
    const el = gridContainerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 100) setContainerWidth(w);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geometry = useMemo(() => {
    const targetH = typeof window !== 'undefined' ? Math.max(540, Math.round(window.innerHeight * 0.68)) : 680;
    return computeBalancedMosaic({
      totalCount: filteredGraduates.length,
      viewportWidth: containerWidth,
      targetHeight: targetH,
      minTileWidth: settings.mosaic_min_tile_w,
      minTileHeight: settings.mosaic_min_tile_h,
      gutter: settings.mosaic_gutter,
      aspectRatio: settings.mosaic_aspect_ratio,
      expandedBatches,
      batchSize: settings.mosaic_batch_size,
    });
  }, [filteredGraduates.length, containerWidth, settings, expandedBatches]);

  const rowsData = useMemo(() => {
    const slice = filteredGraduates.slice(0, geometry.visibleCount);
    const out: Graduate[][] = [];
    let cursor = 0;
    for (const count of geometry.rowDistribution) {
      out.push(slice.slice(cursor, cursor + count));
      cursor += count;
    }
    return out;
  }, [filteredGraduates, geometry]);

  useEffect(() => {
    return animateZoneOnScroll(sectionRef.current, '[data-hero-anim]', heroZone, isRtl);
  }, [heroZone, isRtl]);

  useEffect(() => {
    if (!gridContainerRef.current || !mosaicZone?.enabled) return;
    const cards = gridContainerRef.current.querySelectorAll('[data-mosaic-tile]');
    if (!cards.length) return;
    const tween = animateElementsWithPreset(cards, mosaicZone.preset_key, {
      durationMs: mosaicZone.duration_ms,
      staggerMs: Math.min(mosaicZone.stagger_ms, 26),
      intensity: mosaicZone.intensity,
      easing: mosaicZone.easing,
      isRtl,
    });
    return () => {
      tween?.kill();
    };
  }, [activeDept, expandedBatches, searchQuery, mosaicZone, isRtl]);

  const activePaletteInfo =
    THEME_PALETTES.find((p) => p.key === settings.active_palette) || THEME_PALETTES[0];

  const marqueeItems = useMemo(() => {
    const deptCount = departments.filter((d) => d.is_visible).length;
    const base =
      lang === 'ar'
        ? [
            settings.brand_mark,
            `دفعة ${settings.class_year}`,
            settings.college_ar,
            `${visibleRoster.length} خريجاً وخريجة`,
            `${deptCount} أقسام علمية`,
            settings.ceremony_date_ar,
          ]
        : [
            settings.brand_mark,
            `Class of ${settings.class_year}`,
            settings.college_en,
            `${visibleRoster.length} Graduates`,
            `${deptCount} Academic Departments`,
            settings.ceremony_date_en,
          ];
    return [...base, ...base, ...base, ...base];
  }, [settings, departments, visibleRoster.length, lang]);

  return (
    <section
      ref={sectionRef}
      id="section-mosaic"
      className="relative stage-atmosphere border-b border-[var(--border-hairline)]"
    >
      {/* MONUMENTAL CINEMA HERO */}
      <div className="stage-container pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Typographic Column */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div
                data-hero-anim
                className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wider text-[var(--gold-300)] mb-6"
              >
                <span>{lang === 'ar' ? settings.college_ar : settings.college_en}</span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                <span className="text-[var(--text-secondary)]">
                  {lang === 'ar' ? settings.university_ar : settings.university_en}
                </span>
              </div>

              <h1
                data-hero-anim
                className="font-display font-bold text-[clamp(2.5rem,4.5vw,4.55rem)] leading-[1.08] tracking-tight text-[var(--text-primary)] mb-6"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'ar' ? settings.ceremony_title_ar : settings.ceremony_title_en}
              </h1>

              <p
                data-hero-anim
                className="text-base sm:text-lg text-[var(--text-secondary)] leading-[1.7] max-w-xl mb-10"
              >
                {lang === 'ar' ? settings.sec1_sub_ar : settings.sec1_sub_en}
              </p>

              {/* Editorial Ceremony Ledger (Hairline Rules, Zero Boxes) */}
              <div
                data-hero-anim
                className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-y border-[var(--border-hairline)] mb-10"
              >
                <div>
                  <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1.5">
                    {lang === 'ar' ? 'تاريخ الحفل' : 'Ceremony Date'}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {lang === 'ar' ? settings.ceremony_date_ar : settings.ceremony_date_en}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1.5">
                    {lang === 'ar' ? 'المكان' : 'Venue'}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {lang === 'ar' ? settings.venue_ar : settings.venue_en}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1.5">
                    {lang === 'ar' ? 'الدفعة' : 'Class'}
                  </div>
                  <div className="text-sm font-semibold text-[var(--gold-300)] font-mono-tabular">
                    {settings.brand_mark} · {settings.class_year}
                  </div>
                </div>
              </div>
            </div>

            {/* Restrained Primary Focal CTA Pair (Single Dominant Action) */}
            <div data-hero-anim className="flex flex-wrap items-center gap-4">
              <a
                href="#section-stage"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg text-sm font-semibold bg-gold-solid whitespace-nowrap shrink-0"
              >
                <span>{lang === 'ar' ? 'استعراض الطلاب (3D)' : 'Explore 3D Stage'}</span>
                <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
              </a>

              <button
                type="button"
                onClick={() => onNavigateRoute('/stage')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--gold-400)] hover:text-[var(--gold-300)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ar' ? 'شاشة العرض الكاملة' : 'Open Projector Screen'}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--gold-400)]" />
              </button>
            </div>
          </div>

          {/* Right Column: Full-Height Cinema Auditorium + Live Three.js 3D Mortarboard Sculpture */}
          <div className="lg:col-span-6 xl:col-span-6 relative cinema-frame-corners rounded-2xl overflow-hidden hairline-gold min-h-[460px] lg:min-h-[540px] bg-[#06070B] flex flex-col">
            {/* Atmospheric Grand Auditorium Hall Photograph blended softly behind WebGL */}
            <img
              src={EDITORIAL_MEDIA.auditoriumHall}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 pointer-events-none select-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(212,175,55,0.08) 0%, rgba(6,7,11,0.58) 65%, rgba(6,7,11,0.92) 100%)',
              }}
            />

            <div className="relative z-10 flex-1">
              <HeroMonolith3D
                accentHex={activePaletteInfo.accent}
                canvasHex={activePaletteInfo.canvas}
                className="h-full"
              />
            </div>

            {/* Minimal Floating Caption */}
            <div className="pointer-events-none absolute bottom-5 inset-x-7 z-20 flex items-center justify-between text-[11px] font-mono-tabular text-[#D4AF37]/85 tracking-wider">
              <span>{settings.brand_mark} · CLASS OF {settings.class_year}</span>
              <span className="text-[#B4BDD0]">
                {lang === 'ar' ? 'حفل التخرج' : 'GRADUATION STAGE'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* EDITORIAL MARQUEE DIVIDER RIBBON */}
      <div className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)]/55 py-3.5 overflow-hidden select-none">
        <div className="marquee-track items-center gap-10 text-xs tracking-[0.18em] text-[var(--text-secondary)]">
          {marqueeItems.map((item, i) => (
            <span key={i} className="inline-flex items-center gap-10 whitespace-nowrap">
              <span className={i % 6 === 0 ? 'font-display font-semibold text-[var(--gold-400)]' : ''}>
                {item}
              </span>
              <span className="text-[var(--gold-400)]/55" aria-hidden="true">◆</span>
            </span>
          ))}
        </div>
      </div>

      {/* FULL-WIDTH KPI LEDGER */}
      <div className="stage-container pt-14 pb-24">
        <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[var(--border-hairline)] pb-12 mb-14 gap-y-8 gap-x-6">
          <div className="lg:pe-6 lg:border-e border-[var(--border-hairline)]">
            <div className="text-xs text-[var(--text-muted)] mb-2">
              {lang === 'ar' ? 'عدد الخريجين' : 'Graduates'}
            </div>
            <div className="text-3xl sm:text-4xl font-display font-bold text-[var(--text-primary)] tabular-nums">
              {visibleRoster.length}
            </div>
          </div>

          <div className="lg:px-6 lg:border-e border-[var(--border-hairline)]">
            <div className="text-xs text-[var(--text-muted)] mb-2">
              {lang === 'ar' ? 'الأقسام' : 'Departments'}
            </div>
            <div className="text-3xl sm:text-4xl font-display font-bold text-[var(--text-primary)] tabular-nums">
              {departments.filter((d) => d.is_visible).length}
            </div>
          </div>

          <div className="lg:px-6 lg:border-e border-[var(--border-hairline)]">
            <div className="text-xs text-[var(--text-muted)] mb-2">
              {lang === 'ar' ? 'توزيع الشبكة' : 'Grid Layout'}
            </div>
            <div className="text-3xl sm:text-4xl font-mono-tabular font-semibold text-[var(--gold-400)]">
              {geometry.columns}×{geometry.rows}
              <span className="text-xs font-normal text-[var(--text-muted)] ms-2">
                {geometry.tileWidth}×{geometry.tileHeight}px
              </span>
            </div>
          </div>

          <div className="lg:ps-6 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs text-[var(--text-muted)] mb-2">
                {lang === 'ar' ? 'هيئة التدريس' : 'Faculty'}
              </div>
              <div className="text-3xl sm:text-4xl font-display font-bold text-[var(--text-primary)] tabular-nums">
                {facultyCount}
              </div>
            </div>
          </div>
        </div>

        {/* Section 1 Gallery Header & Filter Controls */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-10">
          <div>
            <div className="text-xs font-medium tracking-wider text-[var(--gold-400)] mb-2">
              01. {lang === 'ar' ? 'صور الدفعة' : 'Class Portraits'}
            </div>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]"
              style={{ textWrap: 'balance' }}
            >
              {lang === 'ar' ? settings.sec1_title_ar : settings.sec1_title_en}
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-2 tabular-nums">
              {lang === 'ar'
                ? `عرض ${geometry.visibleCount} من أصل ${filteredGraduates.length} طالب`
                : `Showing ${geometry.visibleCount} of ${filteredGraduates.length} students`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setExpandedBatches(0);
                }}
                placeholder={lang === 'ar' ? 'ابحث بالاسم أو رقم المسرح...' : 'Search name, project, or #...'}
                className="ps-10 pe-4 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--gold-400)] w-60"
              />
            </div>

            {/* Clean Segmented Department Filter */}
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => {
                  setActiveDept('ALL');
                  setExpandedBatches(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeDept === 'ALL'
                    ? 'bg-gold-solid font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {lang === 'ar' ? 'الجميع' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDept('HONORS');
                  setExpandedBatches(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeDept === 'HONORS'
                    ? 'bg-gold-solid font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {lang === 'ar' ? 'الأوائل' : 'Honors'}
              </button>
              {departments
                .filter((d) => d.is_visible)
                .map((d) => (
                  <button
                    key={d.code}
                    type="button"
                    onClick={() => {
                      setActiveDept(d.code);
                      setExpandedBatches(0);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeDept === d.code
                        ? 'bg-gold-solid font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {d.code}
                  </button>
                ))}
            </div>

            {/* Subtle Ambience Palette & Language Switcher (Workspace Toolbar, Not Hero Clutter) */}
            <select
              value={settings.active_palette}
              onChange={(e) => onSelectPalette(e.target.value as PaletteKey)}
              aria-label="Theme Palette"
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--gold-400)] cursor-pointer"
            >
              {THEME_PALETTES.map((p) => (
                <option key={p.key} value={p.key}>
                  {lang === 'ar' ? p.name_ar : p.name_en}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onSelectLang(lang === 'ar' ? 'en' : 'ar')}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'ar' ? 'EN' : 'العربية'}
            </button>
          </div>
        </div>

        {/* Mathematically Balanced Museum Gallery Rows */}
        <div ref={gridContainerRef} className="w-full space-y-4">
          {rowsData.length === 0 ? (
            <div className="border-y border-[var(--border-hairline)] py-20 text-center text-[var(--text-muted)]">
              {lang === 'ar' ? 'لا يوجد خريجون مطابقون لنتيجة البحث الحالية.' : 'No graduates match the current filter.'}
            </div>
          ) : (
            rowsData.map((rowGrads, rowIdx) => (
              <div
                key={`row-${rowIdx}-${rowGrads.length}`}
                className="grid w-full"
                style={{
                  gridTemplateColumns: `repeat(${rowGrads.length}, minmax(0, 1fr))`,
                  gap: `${settings.mosaic_gutter}px`,
                }}
              >
                {rowGrads.map((grad) => {
                  const name = lang === 'ar' ? grad.full_name_ar : grad.full_name_en;
                  const spec = lang === 'ar' ? grad.specialization_ar : grad.specialization_en;
                  return (
                    <button
                      key={grad.id}
                      type="button"
                      data-mosaic-tile
                      onClick={() => setModalGraduate(grad)}
                      style={{ height: `${geometry.tileHeight}px` }}
                      className={`gallery-card group relative rounded-xl overflow-hidden text-start bg-[var(--bg-surface)] border focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-400)] cursor-pointer ${
                        grad.is_valedictorian
                          ? 'border-[var(--border-strong)]'
                          : 'border-[var(--border-hairline)]'
                      }`}
                    >
                      <img
                        src={grad.photo_url}
                        alt={name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        style={{ objectPosition: `${grad.focal_x}% ${grad.focal_y}%` }}
                      />

                      {/* Measured Scrim: protects legibility without crushing the upper portrait */}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#05060A]/95 via-[#05060A]/30 to-[#05060A]/10" />

                      {/* Clean unboxed top index */}
                      <div className="absolute top-3 inset-x-3.5 flex items-center justify-between text-[11px] font-mono-tabular">
                        <span className="text-[#F4DF96] drop-shadow">
                          #{grad.stage_number} · {grad.department_code}
                        </span>
                        {grad.is_valedictorian && (
                          <span className="text-[#FAF0CA] tracking-wide font-semibold">
                            {lang === 'ar' ? 'الأول' : 'Valedictorian'}
                          </span>
                        )}
                      </div>

                      {/* Crisp museum plate caption at base */}
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <div className="font-display text-base font-bold text-white truncate leading-snug">
                          {name}
                        </div>
                        <div className="text-xs text-white/75 truncate mt-0.5">{spec}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Progressive "See More" & Stage Jump */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          {geometry.seeMoreRequired && (
            <button
              type="button"
              onClick={() => setExpandedBatches((b) => b + 1)}
              className="px-7 py-3.5 rounded-lg text-sm font-semibold bg-gold-solid cursor-pointer tabular-nums"
            >
              {lang === 'ar'
                ? `عرض المزيد من الخريجين (+${geometry.remainingCount})`
                : `Load More Graduates (+${geometry.remainingCount})`}
            </button>
          )}
          <a
            href="#section-stage"
            className="px-6 py-3.5 rounded-lg text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--gold-400)] hover:text-[var(--gold-300)] transition-colors"
          >
            {lang === 'ar' ? 'الانتقال إلى منصة التكريم ثلاثية الأبعاد' : 'Continue to 3D Stage Showcase'}
          </a>
        </div>
      </div>

      {/* Museum Lightbox Modal */}
      {modalGraduate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalGraduate(null)}
        >
          <div
            className="relative w-full max-w-4xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalGraduate(null)}
              aria-label="Close"
              className="absolute top-4 end-4 z-10 w-10 h-10 rounded-lg bg-black/65 text-white hover:bg-black/90 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-5 bg-[#06070B] min-h-[340px]">
                <img
                  src={modalGraduate.photo_url}
                  alt={lang === 'ar' ? modalGraduate.full_name_ar : modalGraduate.full_name_en}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `${modalGraduate.focal_x}% ${modalGraduate.focal_y}%` }}
                />
              </div>
              <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono-tabular text-[var(--gold-400)] tracking-wider mb-3">
                    STAGE #{modalGraduate.stage_number} · {modalGraduate.department_code} · GPA{' '}
                    {modalGraduate.gpa_value.toFixed(2)}
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] leading-tight mb-2">
                    {lang === 'ar' ? modalGraduate.full_name_ar : modalGraduate.full_name_en}
                  </h3>
                  <div className="text-sm text-[var(--gold-300)] pb-6 border-b border-[var(--border-hairline)]">
                    {lang === 'ar' ? modalGraduate.gpa_honors_ar : modalGraduate.gpa_honors_en}
                  </div>

                  <div className="py-6 border-b border-[var(--border-hairline)]">
                    <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1.5">
                      {lang === 'ar' ? 'مشروع التخرج' : 'Capstone Project'}
                    </div>
                    <div className="text-lg font-semibold text-[var(--text-primary)] mb-2">
                      {lang === 'ar' ? modalGraduate.project_title_ar : modalGraduate.project_title_en}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {lang === 'ar' ? modalGraduate.project_summary_ar : modalGraduate.project_summary_en}
                    </p>
                  </div>

                  <blockquote className="pt-6 font-display text-base italic text-[var(--text-secondary)] leading-relaxed">
                    “{lang === 'ar' ? modalGraduate.quote_ar : modalGraduate.quote_en}”
                  </blockquote>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const gid = modalGraduate.id;
                      setModalGraduate(null);
                      onJumpToStageGraduate(gid);
                    }}
                    className="px-6 py-3 rounded-lg text-sm font-semibold bg-gold-solid cursor-pointer"
                  >
                    {lang === 'ar' ? 'فتح في منصة القسم الثاني (3D)' : 'Spotlight in 3D Stage'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalGraduate(null)}
                    className="px-5 py-3 rounded-lg text-sm border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    {lang === 'ar' ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

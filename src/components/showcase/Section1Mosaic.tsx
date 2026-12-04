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

  // GSAP Hero Entrance
  useEffect(() => {
    return animateZoneOnScroll(sectionRef.current, '[data-hero-anim]', heroZone, isRtl);
  }, [heroZone, isRtl]);

  // GSAP Mosaic Cascade when filter or batch changes
  useEffect(() => {
    if (!gridContainerRef.current || !mosaicZone?.enabled) return;
    const cards = gridContainerRef.current.querySelectorAll('[data-mosaic-tile]');
    if (!cards.length) return;
    const tween = animateElementsWithPreset(cards, mosaicZone.preset_key, {
      durationMs: mosaicZone.duration_ms,
      staggerMs: Math.min(mosaicZone.stagger_ms, 28),
      intensity: mosaicZone.intensity,
      easing: mosaicZone.easing,
      isRtl,
    });
    return () => {
      tween?.kill();
    };
  }, [activeDept, expandedBatches, searchQuery, mosaicZone, isRtl]);

  const activePaletteInfo = THEME_PALETTES.find((p) => p.key === settings.active_palette) || THEME_PALETTES[0];

  return (
    <section ref={sectionRef} id="section-mosaic" className="relative pt-10 pb-24 border-b border-[var(--border-hairline)]">
      <div className="stage-container">
        {/* Split-Screen Monumental Hero (Left Copy + Right Three.js 3D Monolith) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch mb-10">
          <div className="lg:col-span-7 flex flex-col justify-between py-2">
            <div>
              <div
                data-hero-anim
                className="text-xs font-medium tracking-wider text-[var(--gold-300)] mb-4"
              >
                {lang === 'ar' ? settings.college_ar : settings.college_en}
                <span className="mx-2 text-[var(--text-muted)]" aria-hidden="true">·</span>
                <span className="text-[var(--text-secondary)]">
                  {lang === 'ar' ? settings.university_ar : settings.university_en}
                </span>
              </div>

              <h1
                data-hero-anim
                className="font-display font-bold text-[clamp(2.25rem,4.1vw,4.15rem)] leading-[1.12] tracking-tight text-[var(--text-primary)] mb-5"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'ar' ? settings.ceremony_title_ar : settings.ceremony_title_en}
              </h1>

              <p
                data-hero-anim
                className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mb-8"
              >
                {lang === 'ar' ? settings.sec1_sub_ar : settings.sec1_sub_en}
              </p>

              {/* Ceremony Metadata Bar (Zero-Pill Clean Editorial) */}
              <div
                data-hero-anim
                className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-5 border-y border-[var(--border-hairline)] mb-8"
              >
                <div>
                  <div className="text-xs text-[var(--text-muted)] mb-1">
                    {lang === 'ar' ? 'تاريخ الحفل' : 'Ceremony Date'}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {lang === 'ar' ? settings.ceremony_date_ar : settings.ceremony_date_en}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)] mb-1">
                    {lang === 'ar' ? 'المقر والقاعة' : 'Grand Venue'}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {lang === 'ar' ? settings.venue_ar : settings.venue_en}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)] mb-1">
                    {lang === 'ar' ? 'الدفعة الرسمية' : 'Official Cohort'}
                  </div>
                  <div className="text-sm font-semibold text-[var(--gold-300)] font-mono-tabular">
                    {settings.brand_mark} · {settings.class_year}
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Workspace Controls Bar (Stage Launch + Palette + Language) */}
            <div data-hero-anim className="flex flex-wrap items-center gap-3">
              <a
                href="#section-stage"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-gold-solid transition-all whitespace-nowrap shrink-0"
              >
                <span>{lang === 'ar' ? 'استعراض الحلزون ثلاثي الأبعاد' : 'Explore 3D Stage'}</span>
                <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
              </a>

              <button
                type="button"
                onClick={() => onNavigateRoute('/stage')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium surface-elevated text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ar' ? 'شاشة البروجكتور' : 'Projector Screen'}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--gold-400)]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateRoute('/stage-controller')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium surface-elevated text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'ar' ? 'وحدة التحكم المباشر' : 'Operator Deck'}</span>
              </button>

              <select
                value={settings.active_palette}
                onChange={(e) => onSelectPalette(e.target.value as PaletteKey)}
                aria-label="Theme Palette"
                className="px-3.5 py-2.5 rounded-lg text-xs font-medium bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-400)] cursor-pointer"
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
                className="px-3.5 py-2.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--gold-400)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ar' ? 'English (LTR)' : 'العربية (RTL)'}
              </button>
            </div>
          </div>

          {/* Right Column: Live Three.js 3D Monolith Ceremony Crest */}
          <div className="lg:col-span-5 relative rounded-2xl surface-panel overflow-hidden min-h-[400px] lg:min-h-[460px] flex flex-col">
            <HeroMonolith3D
              accentHex={activePaletteInfo.accent}
              canvasHex={activePaletteInfo.canvas}
              className="flex-1"
            />
            <div className="px-5 py-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)]">
              <span className="font-mono-tabular text-[var(--gold-300)]">
                {settings.brand_mark} · {settings.class_year}
              </span>
              <span>
                {lang === 'ar' ? 'منصة ثلاثية الأبعاد تفاعلية' : 'Interactive WebGL Ceremony Crest'}
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Architectural KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-xl overflow-hidden mb-16">
          <div className="bg-[var(--bg-surface)] px-6 py-5">
            <div className="text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'إجمالي الخريجين' : 'Graduating Cohort'}
            </div>
            <div className="text-2xl sm:text-3xl font-display font-bold text-[var(--text-primary)] tabular-nums">
              {visibleRoster.length}
            </div>
          </div>
          <div className="bg-[var(--bg-surface)] px-6 py-5">
            <div className="text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'الأقسام العلمية' : 'Academic Departments'}
            </div>
            <div className="text-2xl sm:text-3xl font-display font-bold text-[var(--text-primary)] tabular-nums">
              {departments.filter((d) => d.is_visible).length}
            </div>
          </div>
          <div className="bg-[var(--bg-surface)] px-6 py-5">
            <div className="text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'هندسة الفسيفساء الحية' : 'Live Mosaic Geometry'}
            </div>
            <div className="text-2xl sm:text-3xl font-mono-tabular font-bold text-[var(--gold-400)]">
              {geometry.columns} × {geometry.rows}
              <span className="text-xs font-normal text-[var(--text-muted)] mx-2">
                ({geometry.tileWidth}×{geometry.tileHeight}px)
              </span>
            </div>
          </div>
          <div className="bg-[var(--bg-surface)] px-6 py-5">
            <div className="text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'هيئة التدريس المكرّمة' : 'Honored Faculty'}
            </div>
            <div className="text-2xl sm:text-3xl font-display font-bold text-[var(--text-primary)] tabular-nums">
              {facultyCount}
            </div>
          </div>
        </div>

        {/* Section 1 Mosaic Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-8">
          <div>
            <div className="text-xs font-medium text-[var(--gold-400)] mb-1.5">
              01. {lang === 'ar' ? 'فسيفساء الدفعة المتوازنة رياضياً' : 'Mathematically Balanced Cohort Mosaic'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {lang === 'ar' ? settings.sec1_title_ar : settings.sec1_title_en}
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1 tabular-nums">
              {lang === 'ar'
                ? `عرض ${geometry.visibleCount} من أصل ${filteredGraduates.length} خريج وخريجة`
                : `Showing ${geometry.visibleCount} of ${filteredGraduates.length} graduates`}
              {geometry.orphanBalanced
                ? lang === 'ar'
                  ? ' · تم تفعيل موازنة الصف الأخير تلقائياً'
                  : ' · Last-row orphan balancer active'
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setExpandedBatches(0);
                }}
                placeholder={lang === 'ar' ? 'ابحث بالاسم أو رقم المسرح...' : 'Search name, project, or stage #...'}
                className="ps-9 pe-4 py-2 rounded-lg text-sm bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--gold-400)] w-64"
              />
            </div>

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
                {lang === 'ar' ? 'الأوائل والشرف' : 'Honors'}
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
          </div>
        </div>

        {/* Mathematically Balanced Rows (Zero Orphan Dangling Cards) */}
        <div ref={gridContainerRef} className="w-full space-y-4">
          {rowsData.length === 0 ? (
            <div className="surface-panel rounded-xl py-16 text-center text-[var(--text-muted)]">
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
                      className="group relative rounded-xl overflow-hidden text-start bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-all duration-300 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-400)] cursor-pointer"
                    >
                      <img
                        src={grad.photo_url}
                        alt={name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        style={{ objectPosition: `${grad.focal_x}% ${grad.focal_y}%` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

                      <div className="absolute inset-x-0 bottom-0 p-3.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-[var(--gold-300)] mb-1">
                          <span>#{grad.stage_number}</span>
                          <span aria-hidden="true">·</span>
                          <span>{grad.department_code}</span>
                          {grad.is_valedictorian && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#FAF0CA]">
                                {lang === 'ar' ? 'الأول' : 'Valedictorian'}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-white truncate">{name}</div>
                        <div className="text-xs text-white/70 truncate mt-0.5">{spec}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Progressive "See More" & Jump to Section 2 */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          {geometry.seeMoreRequired && (
            <button
              type="button"
              onClick={() => setExpandedBatches((b) => b + 1)}
              className="px-6 py-3 rounded-lg text-sm font-semibold bg-gold-solid transition-all cursor-pointer tabular-nums"
            >
              {lang === 'ar'
                ? `عرض المزيد من الخريجين (+${geometry.remainingCount})`
                : `Load More Graduates (+${geometry.remainingCount})`}
            </button>
          )}
          <a
            href="#section-stage"
            className="px-6 py-3 rounded-lg text-sm font-medium surface-elevated text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
          >
            {lang === 'ar' ? 'الانتقال إلى منصة التكريم ثلاثية الأبعاد' : 'Continue to 3D Stage Showcase'}
          </a>
        </div>
      </div>

      {/* Quick Graduate Spotlight Modal */}
      {modalGraduate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalGraduate(null)}
        >
          <div
            className="relative w-full max-w-3xl rounded-2xl surface-panel border-[var(--border-strong)] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalGraduate(null)}
              aria-label="Close"
              className="absolute top-4 end-4 z-10 w-9 h-9 rounded-lg bg-black/60 text-white hover:bg-black/90 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-5 bg-[var(--bg-input)] min-h-[280px]">
                <img
                  src={modalGraduate.photo_url}
                  alt={lang === 'ar' ? modalGraduate.full_name_ar : modalGraduate.full_name_en}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `${modalGraduate.focal_x}% ${modalGraduate.focal_y}%` }}
                />
              </div>
              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono-tabular text-[var(--gold-400)] mb-2">
                    STAGE #{modalGraduate.stage_number} · {modalGraduate.department_code} · GPA{' '}
                    {modalGraduate.gpa_value.toFixed(2)}
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mb-1">
                    {lang === 'ar' ? modalGraduate.full_name_ar : modalGraduate.full_name_en}
                  </h3>
                  <div className="text-sm text-[var(--gold-300)] mb-4">
                    {lang === 'ar' ? modalGraduate.gpa_honors_ar : modalGraduate.gpa_honors_en}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mb-1">
                    {lang === 'ar' ? 'مشروع التخرج' : 'Capstone Project'}
                  </div>
                  <div className="text-base font-semibold text-[var(--text-primary)] mb-2">
                    {lang === 'ar' ? modalGraduate.project_title_ar : modalGraduate.project_title_en}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
                    {lang === 'ar' ? modalGraduate.project_summary_ar : modalGraduate.project_summary_en}
                  </p>
                  <p className="text-sm italic text-[var(--text-secondary)] border-t border-[var(--border-hairline)] pt-4">
                    “{lang === 'ar' ? modalGraduate.quote_ar : modalGraduate.quote_en}”
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const gid = modalGraduate.id;
                      setModalGraduate(null);
                      onJumpToStageGraduate(gid);
                    }}
                    className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-gold-solid cursor-pointer"
                  >
                    {lang === 'ar' ? 'فتح في منصة القسم الثاني (3D)' : 'Open in Section 2 Stage'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalGraduate(null)}
                    className="px-4 py-2.5 rounded-lg text-sm surface-elevated text-[var(--text-primary)] cursor-pointer"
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

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SECTION2_LAYOUT_PRESETS } from '../../data/seedData';
import type {
  Department,
  Graduate,
  Lang,
  Section2Block,
  Section2CustomField,
  Section2LayoutKey,
  SiteSettings,
} from '../../types';
import { Spiral3DCanvas } from '../three/Spiral3DCanvas';
import { GraduateDossier } from './GraduateDossier';

interface Section2ShowcaseProps {
  settings: SiteSettings;
  departments: Department[];
  graduates: Graduate[];
  blocks: Section2Block[];
  customFields: Section2CustomField[];
  lang: Lang;
  isRtl: boolean;
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onChangeLayout?: (layout: Section2LayoutKey) => void;
}

export const Section2Showcase: React.FC<Section2ShowcaseProps> = ({
  settings,
  departments,
  graduates,
  blocks,
  customFields,
  lang,
  isRtl,
  activeIndex,
  onSelectIndex,
  onChangeLayout,
}) => {
  const [localLayout, setLocalLayout] = useState<Section2LayoutKey | null>(null);
  const layout: Section2LayoutKey = localLayout || settings.sec2_layout || 'spiral_3d';

  const roster = useMemo(
    () =>
      graduates
        .filter((g) => g.is_visible)
        .sort((a, b) => a.display_order - b.display_order),
    [graduates]
  );

  const safeIdx = Math.max(0, Math.min(roster.length - 1, activeIndex));
  const activeGrad = roster[safeIdx];
  const prevGrad = roster.length > 1 ? roster[(safeIdx - 1 + roster.length) % roster.length] : null;
  const nextGrad = roster.length > 1 ? roster[(safeIdx + 1) % roster.length] : null;

  const handleLayoutPick = (key: Section2LayoutKey) => {
    setLocalLayout(key);
    onChangeLayout?.(key);
  };

  if (!activeGrad) return null;

  return (
    <section
      id="section-stage"
      className="relative py-24 border-b border-[var(--border-hairline)]"
      style={{ backgroundColor: settings.sec2_bg_color || 'var(--bg-canvas)' }}
    >
      <div className="stage-container">
        {/* Header & 6-Layout Switcher */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-10">
          <div>
            <div className="text-xs font-medium mb-1.5" style={{ color: settings.sec2_accent_color }}>
              02. {lang === 'ar' ? 'منصة التكريم الديناميكية (6 قوالب)' : 'Dynamic Stage Showcase (6 Switchable Layouts)'}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              {lang === 'ar' ? settings.sec2_title_ar : settings.sec2_title_en}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
              {lang === 'ar' ? settings.sec2_sub_ar : settings.sec2_sub_en}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
              role="group"
              aria-label="Section 2 Layout Switcher"
            >
              {SECTION2_LAYOUT_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handleLayoutPick(preset.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    layout === preset.key
                      ? 'bg-gold-solid font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lang === 'ar' ? preset.name_ar.split(' (')[0] : preset.name_en.split(' ')[0] + ' ' + (preset.name_en.split(' ')[1] || '')}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg px-2 py-1">
              <button
                type="button"
                onClick={() => onSelectIndex((safeIdx - 1 + roster.length) % roster.length)}
                aria-label="Previous Graduate"
                className="p-1.5 rounded hover:bg-white/10 text-[var(--text-primary)] cursor-pointer"
              >
                {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <span className="text-xs font-mono-tabular text-[var(--text-primary)] px-2">
                {String(safeIdx + 1).padStart(2, '0')} / {String(roster.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => onSelectIndex((safeIdx + 1) % roster.length)}
                aria-label="Next Graduate"
                className="p-1.5 rounded hover:bg-white/10 text-[var(--text-primary)] cursor-pointer"
              >
                {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* LAYOUT 1: TRUE WebGL Three.js 3D Helical Spiral + Side Modular Dossier */}
        {layout === 'spiral_3d' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <Spiral3DCanvas
                graduates={roster}
                activeIndex={safeIdx}
                onSelectIndex={onSelectIndex}
                lang={lang}
                isRtl={isRtl}
                accentHex={settings.sec2_accent_color}
                bgHex={settings.sec2_bg_color}
              />
              {/* Precision Scrubber */}
              <div className="flex items-center gap-4 px-4 py-3 rounded-xl surface-panel">
                <span className="text-xs font-mono-tabular text-[var(--text-muted)] whitespace-nowrap">
                  #{roster[0]?.stage_number}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, roster.length - 1)}
                  value={safeIdx}
                  onChange={(e) => onSelectIndex(Number(e.target.value))}
                  aria-label="Scrub 3D Spiral"
                  className="flex-1 accent-[var(--gold-400)] cursor-pointer"
                />
                <span className="text-xs font-mono-tabular text-[var(--text-muted)] whitespace-nowrap">
                  #{roster[roster.length - 1]?.stage_number}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 surface-panel rounded-2xl p-6 sm:p-7">
              <GraduateDossier
                graduate={activeGrad}
                blocks={blocks}
                customFields={customFields}
                departments={departments}
                lang={lang}
                isRtl={isRtl}
                accentColor={settings.sec2_accent_color}
                textScale={settings.sec2_text_scale}
                visiblePhotosLimit={settings.sec2_visible_photos}
                transitionMs={settings.sec2_transition_ms}
                hidePortraitBlock={true}
              />
            </div>
          </div>
        )}

        {/* LAYOUT 2: Auditorium Hero Spotlight */}
        {layout === 'stage_spotlight' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden hairline-gold min-h-[520px] bg-[var(--bg-surface)]">
              <img
                src={activeGrad.photo_url}
                alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                className="w-full h-full object-cover"
                style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute bottom-6 inset-x-6">
                <div className="text-xs font-mono-tabular" style={{ color: settings.sec2_accent_color }}>
                  STAGE #{activeGrad.stage_number} · {activeGrad.department_code}
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1">
                  {lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 surface-panel rounded-2xl p-7 sm:p-9">
              <GraduateDossier
                graduate={activeGrad}
                blocks={blocks}
                customFields={customFields}
                departments={departments}
                lang={lang}
                isRtl={isRtl}
                accentColor={settings.sec2_accent_color}
                textScale={settings.sec2_text_scale}
                visiblePhotosLimit={settings.sec2_visible_photos}
                transitionMs={settings.sec2_transition_ms}
                hidePortraitBlock={true}
              />
            </div>
          </div>
        )}

        {/* LAYOUT 3: Monolith Editorial Split (1px Hairline Architecture) */}
        {layout === 'editorial_split' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[var(--border-hairline)] rounded-2xl overflow-hidden bg-[var(--bg-surface)]">
            <div className="lg:col-span-6 p-8 sm:p-10 border-b lg:border-b-0 lg:border-e border-[var(--border-hairline)]">
              <GraduateDossier
                graduate={activeGrad}
                blocks={blocks}
                customFields={customFields}
                departments={departments}
                lang={lang}
                isRtl={isRtl}
                accentColor={settings.sec2_accent_color}
                textScale={settings.sec2_text_scale}
                visiblePhotosLimit={settings.sec2_visible_photos}
                transitionMs={settings.sec2_transition_ms}
                hidePortraitBlock={true}
              />
            </div>
            <div className="lg:col-span-6 relative min-h-[480px] bg-[var(--bg-input)]">
              <img
                src={activeGrad.photo_url}
                alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                className="w-full h-full object-cover"
                style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
              />
            </div>
          </div>
        )}

        {/* LAYOUT 4: Royal Centerpiece Podium (Prev | Active | Next) */}
        {layout === 'royal_podium' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {prevGrad && (
              <button
                type="button"
                onClick={() => onSelectIndex((safeIdx - 1 + roster.length) % roster.length)}
                className="hidden lg:block lg:col-span-3 rounded-xl overflow-hidden surface-panel opacity-60 hover:opacity-100 transition-opacity text-start cursor-pointer"
              >
                <div className="aspect-[3/4]">
                  <img
                    src={prevGrad.photo_url}
                    alt={lang === 'ar' ? prevGrad.full_name_ar : prevGrad.full_name_en}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">#{prevGrad.stage_number}</div>
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {lang === 'ar' ? prevGrad.full_name_ar : prevGrad.full_name_en}
                  </div>
                </div>
              </button>
            )}

            <div className="lg:col-span-6 surface-panel hairline-gold rounded-2xl p-6 sm:p-8">
              <GraduateDossier
                graduate={activeGrad}
                blocks={blocks}
                customFields={customFields}
                departments={departments}
                lang={lang}
                isRtl={isRtl}
                accentColor={settings.sec2_accent_color}
                textScale={settings.sec2_text_scale}
                visiblePhotosLimit={settings.sec2_visible_photos}
                transitionMs={settings.sec2_transition_ms}
              />
            </div>

            {nextGrad && (
              <button
                type="button"
                onClick={() => onSelectIndex((safeIdx + 1) % roster.length)}
                className="hidden lg:block lg:col-span-3 rounded-xl overflow-hidden surface-panel opacity-60 hover:opacity-100 transition-opacity text-start cursor-pointer"
              >
                <div className="aspect-[3/4]">
                  <img
                    src={nextGrad.photo_url}
                    alt={lang === 'ar' ? nextGrad.full_name_ar : nextGrad.full_name_en}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">#{nextGrad.stage_number}</div>
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {lang === 'ar' ? nextGrad.full_name_ar : nextGrad.full_name_en}
                  </div>
                </div>
              </button>
            )}
          </div>
        )}

        {/* LAYOUT 5: Cinema Filmstrip Carousel */}
        {layout === 'timeline_carousel' && (
          <div className="space-y-6">
            <div className="flex gap-3 overflow-x-auto pb-2">
              {roster.map((g, idx) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  className={`shrink-0 w-36 rounded-xl overflow-hidden border transition-all text-start cursor-pointer ${
                    idx === safeIdx
                      ? 'border-[var(--gold-400)] scale-[1.02]'
                      : 'border-[var(--border-hairline)] opacity-65 hover:opacity-100'
                  }`}
                >
                  <div className="h-28 bg-[var(--bg-surface)]">
                    <img src={g.photo_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div className="p-2 bg-[var(--bg-surface)]">
                    <div className="text-[10px] font-mono-tabular text-[var(--gold-400)]">#{g.stage_number}</div>
                    <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 surface-panel rounded-2xl p-6 sm:p-8 items-stretch">
              <div className="lg:col-span-4 rounded-xl overflow-hidden min-h-[340px]">
                <img
                  src={activeGrad.photo_url}
                  alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
                />
              </div>
              <div className="lg:col-span-8">
                <GraduateDossier
                  graduate={activeGrad}
                  blocks={blocks}
                  customFields={customFields}
                  departments={departments}
                  lang={lang}
                  isRtl={isRtl}
                  accentColor={settings.sec2_accent_color}
                  textScale={settings.sec2_text_scale}
                  visiblePhotosLimit={settings.sec2_visible_photos}
                  transitionMs={settings.sec2_transition_ms}
                  hidePortraitBlock={true}
                />
              </div>
            </div>
          </div>
        )}

        {/* LAYOUT 6: Full-Cohort Cinematic Grid */}
        {layout === 'cinematic_grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {roster.slice(0, 18).map((g, idx) => (
              <article
                key={g.id}
                onClick={() => onSelectIndex(idx)}
                className={`surface-panel rounded-2xl p-5 transition-all cursor-pointer ${
                  idx === safeIdx ? 'border-[var(--border-strong)]' : 'hover:border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-center gap-4 mb-4">
                  <img
                    src={g.photo_url}
                    alt={lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-[var(--border-hairline)]"
                    style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono-tabular" style={{ color: settings.sec2_accent_color }}>
                      #{g.stage_number} · {g.department_code} · {g.gpa_value.toFixed(2)}
                    </div>
                    <h3 className="font-display font-bold text-lg text-[var(--text-primary)] truncate">
                      {lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    </h3>
                    <div className="text-xs text-[var(--text-muted)] truncate">
                      {lang === 'ar' ? g.specialization_ar : g.specialization_en}
                    </div>
                  </div>
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] mb-1">
                  {lang === 'ar' ? g.project_title_ar : g.project_title_en}
                </div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                  {lang === 'ar' ? g.project_summary_ar : g.project_summary_en}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

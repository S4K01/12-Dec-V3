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
      className="relative py-28 border-b border-[var(--border-hairline)] stage-spotlight-aura"
      style={{
        backgroundColor:
          settings.color_mode === 'light' && (!settings.sec2_bg_color || settings.sec2_bg_color.toLowerCase() === '#06070b')
            ? 'var(--bg-canvas)'
            : settings.sec2_bg_color || 'var(--bg-canvas)',
      }}
    >
      <div className="stage-container">
        {/* Section Header & Layout Switcher */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8 pb-10 mb-12 border-b border-[var(--border-hairline)]">
          <div>
            <div className="text-xs font-medium tracking-wider mb-2" style={{ color: settings.sec2_accent_color }}>
              02. {lang === 'ar' ? 'بطاقة كل طالب' : 'Student Spotlight'}
            </div>
            <h2
              className="font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {lang === 'ar' ? settings.sec2_title_ar : settings.sec2_title_en}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-3 max-w-2xl leading-relaxed">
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
                  {lang === 'ar'
                    ? preset.name_ar.split(' (')[0]
                    : preset.name_en.split(' ')[0] + ' ' + (preset.name_en.split(' ')[1] || '')}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg px-2 py-1">
              <button
                type="button"
                onClick={() => onSelectIndex((safeIdx - 1 + roster.length) % roster.length)}
                aria-label="Previous Graduate"
                className="p-1.5 rounded hover:bg-white/10 text-[var(--text-primary)] cursor-pointer"
              >
                {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <span className="text-xs font-mono-tabular text-[var(--gold-300)] px-2">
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

        {/* LAYOUT 1: TRUE WebGL Three.js 3D Helical Spiral + Editorial Monograph Dossier */}
        {layout === 'spiral_3d' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-12 items-start">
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
              {/* Architectural Precision Scrubber */}
              <div className="flex items-center gap-5 px-5 py-3.5 border-y border-[var(--border-hairline)]">
                <span className="text-xs font-mono-tabular text-[var(--gold-400)] whitespace-nowrap">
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

            <div className="lg:col-span-5 lg:ps-4">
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-stretch">
            <div className="lg:col-span-5 relative cinema-frame-corners rounded-2xl overflow-hidden hairline-gold min-h-[540px] bg-[#06070B]">
              <img
                src={activeGrad.photo_url}
                alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute bottom-7 inset-x-7">
                <div className="text-xs font-mono-tabular tracking-wider" style={{ color: settings.sec2_accent_color }}>
                  STAGE #{activeGrad.stage_number} · {activeGrad.department_code}
                </div>
                <div className="font-display text-3xl sm:text-4xl font-bold text-white mt-1.5">
                  {lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 py-2">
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

        {/* LAYOUT 3: Monolith Editorial Split (Hairline Architecture) */}
        {layout === 'editorial_split' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 border-y border-[var(--border-hairline)]">
            <div className="lg:col-span-6 py-10 lg:pe-12 border-b lg:border-b-0 lg:border-e border-[var(--border-hairline)]">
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
            <div className="lg:col-span-6 lg:ps-12 py-10">
              <div className="relative h-full min-h-[520px] rounded-xl overflow-hidden hairline-border bg-[#06070B]">
                <img
                  src={activeGrad.photo_url}
                  alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* LAYOUT 4: Royal Centerpiece Podium (Prev | Active | Next) */}
        {layout === 'royal_podium' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {prevGrad && (
              <button
                type="button"
                onClick={() => onSelectIndex((safeIdx - 1 + roster.length) % roster.length)}
                className="hidden lg:block lg:col-span-3 rounded-xl overflow-hidden border border-[var(--border-hairline)] opacity-55 hover:opacity-100 hover:border-[var(--border-strong)] transition-all text-start cursor-pointer"
              >
                <div className="aspect-[3/4] bg-[#06070B]">
                  <img
                    src={prevGrad.photo_url}
                    alt={lang === 'ar' ? prevGrad.full_name_ar : prevGrad.full_name_en}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 bg-[var(--bg-surface)]">
                  <div className="text-[11px] font-mono-tabular text-[var(--gold-400)]">#{prevGrad.stage_number}</div>
                  <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate mt-0.5">
                    {lang === 'ar' ? prevGrad.full_name_ar : prevGrad.full_name_en}
                  </div>
                </div>
              </button>
            )}

            <div className="lg:col-span-6 surface-panel hairline-gold rounded-2xl p-8 sm:p-10">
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
                className="hidden lg:block lg:col-span-3 rounded-xl overflow-hidden border border-[var(--border-hairline)] opacity-55 hover:opacity-100 hover:border-[var(--border-strong)] transition-all text-start cursor-pointer"
              >
                <div className="aspect-[3/4] bg-[#06070B]">
                  <img
                    src={nextGrad.photo_url}
                    alt={lang === 'ar' ? nextGrad.full_name_ar : nextGrad.full_name_en}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 bg-[var(--bg-surface)]">
                  <div className="text-[11px] font-mono-tabular text-[var(--gold-400)]">#{nextGrad.stage_number}</div>
                  <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate mt-0.5">
                    {lang === 'ar' ? nextGrad.full_name_ar : nextGrad.full_name_en}
                  </div>
                </div>
              </button>
            )}
          </div>
        )}

        {/* LAYOUT 5: Cinema Filmstrip Carousel */}
        {layout === 'timeline_carousel' && (
          <div className="space-y-8">
            <div className="flex gap-3 overflow-x-auto pb-3 border-b border-[var(--border-hairline)]">
              {roster.map((g, idx) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  className={`shrink-0 w-36 rounded-lg overflow-hidden border transition-all text-start cursor-pointer ${
                    idx === safeIdx
                      ? 'border-[var(--gold-400)] opacity-100'
                      : 'border-[var(--border-hairline)] opacity-55 hover:opacity-100'
                  }`}
                >
                  <div className="h-28 bg-[#06070B]">
                    <img src={g.photo_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div className="p-2.5 bg-[var(--bg-surface)]">
                    <div className="text-[10px] font-mono-tabular text-[var(--gold-400)]">#{g.stage_number}</div>
                    <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-4 rounded-xl overflow-hidden hairline-gold min-h-[380px] bg-[#06070B]">
                <img
                  src={activeGrad.photo_url}
                  alt={lang === 'ar' ? activeGrad.full_name_ar : activeGrad.full_name_en}
                  referrerPolicy="no-referrer"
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

        {/* LAYOUT 6: Full-Cohort Roster Grid */}
        {layout === 'cinematic_grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-10">
            {roster.map((g, idx) => (
              <article
                key={g.id}
                onClick={() => onSelectIndex(idx)}
                className={`group pt-6 border-t transition-colors cursor-pointer ${
                  idx === safeIdx
                    ? 'border-[var(--gold-400)]'
                    : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-4 mb-4">
                  <img
                    src={g.photo_url}
                    alt={lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    referrerPolicy="no-referrer"
                    className="w-20 h-24 rounded-lg object-cover shrink-0 border border-[var(--border-hairline)]"
                    style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono-tabular" style={{ color: settings.sec2_accent_color }}>
                      #{g.stage_number} · {g.department_code} · GPA {g.gpa_value.toFixed(2)}
                    </div>
                    <h3 className="font-display font-bold text-xl text-[var(--text-primary)] truncate mt-0.5 group-hover:text-[var(--gold-300)] transition-colors">
                      {lang === 'ar' ? g.full_name_ar : g.full_name_en}
                    </h3>
                    <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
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

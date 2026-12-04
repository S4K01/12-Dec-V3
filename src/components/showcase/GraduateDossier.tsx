import React, { useEffect, useRef } from 'react';
import type {
  Department,
  Graduate,
  Lang,
  Section2Block,
  Section2CustomField,
} from '../../types';
import { animateElementsWithPreset } from '../../lib/gsapMotion';

interface GraduateDossierProps {
  graduate: Graduate;
  blocks: Section2Block[];
  customFields: Section2CustomField[];
  departments: Department[];
  lang: Lang;
  isRtl: boolean;
  accentColor: string;
  textScale: number;
  visiblePhotosLimit: number;
  transitionMs: number;
  hidePortraitBlock?: boolean;
  revealStep?: 1 | 2 | 3;
}

export const GraduateDossier: React.FC<GraduateDossierProps> = ({
  graduate,
  blocks,
  customFields,
  departments,
  lang,
  isRtl,
  accentColor,
  textScale,
  visiblePhotosLimit,
  transitionMs,
  hidePortraitBlock = false,
  revealStep = 3,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const visibleBlocks = blocks
    .filter((b) => b.is_visible)
    .filter((b) => !(hidePortraitBlock && b.block_type === 'hero_portrait'))
    .sort((a, b) => a.display_order - b.display_order)
    .filter((b) => {
      if (revealStep === 1) {
        return ['hero_portrait', 'identity_header', 'department_ribbon', 'specialization_gpa'].includes(
          b.block_type
        );
      }
      if (revealStep === 2) {
        return [
          'hero_portrait',
          'identity_header',
          'department_ribbon',
          'specialization_gpa',
          'graduation_project',
          'tech_stack_chips',
          'favorite_quote',
        ].includes(b.block_type);
      }
      return true;
    });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const nodes = el.querySelectorAll('[data-s2-block]');
    if (!nodes.length) return;
    const primaryPreset = visibleBlocks[0]?.animation_preset || 'champagne_blur_in';
    const tween = animateElementsWithPreset(nodes, primaryPreset, {
      durationMs: Math.min(transitionMs, 780),
      staggerMs: 48,
      isRtl,
    });
    return () => {
      tween?.kill();
    };
  }, [graduate.id, revealStep, visibleBlocks.length, transitionMs, isRtl]);

  const dept = departments.find((d) => d.code === graduate.department_code);
  const name = lang === 'ar' ? graduate.full_name_ar : graduate.full_name_en;
  const nick = lang === 'ar' ? graduate.nickname_ar : graduate.nickname_en;
  const spec = lang === 'ar' ? graduate.specialization_ar : graduate.specialization_en;
  const honors = lang === 'ar' ? graduate.gpa_honors_ar : graduate.gpa_honors_en;
  const projTitle = lang === 'ar' ? graduate.project_title_ar : graduate.project_title_en;
  const projSum = lang === 'ar' ? graduate.project_summary_ar : graduate.project_summary_en;
  const quote = lang === 'ar' ? graduate.quote_ar : graduate.quote_en;
  const dedication = lang === 'ar' ? graduate.dedication_ar : graduate.dedication_en;

  const activeCustomFields = customFields
    .filter((f) => f.is_visible && graduate.custom_fields[f.field_key])
    .sort((a, b) => a.display_order - b.display_order);

  return (
    <div
      ref={containerRef}
      className="space-y-4"
      style={{ fontSize: `${Math.max(0.85, Math.min(1.3, textScale))}rem` }}
    >
      {visibleBlocks.map((block) => {
        const blockTitle = lang === 'ar' ? block.title_ar : block.title_en;

        switch (block.block_type) {
          case 'hero_portrait':
            return (
              <div
                key={block.id}
                data-s2-block
                className="relative rounded-xl overflow-hidden border border-[var(--border-hairline)] aspect-[4/3] max-h-[340px]"
              >
                <img
                  src={graduate.photo_url}
                  alt={name}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `${graduate.focal_x}% ${graduate.focal_y}%` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 start-4 text-xs font-mono-tabular" style={{ color: accentColor }}>
                  STAGE #{graduate.stage_number} · {graduate.department_code}
                </div>
              </div>
            );

          case 'identity_header':
            return (
              <div key={block.id} data-s2-block className="pb-3 border-b border-[var(--border-hairline)]">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular mb-1.5" style={{ color: accentColor }}>
                  <span>STAGE #{graduate.stage_number}</span>
                  <span aria-hidden="true">·</span>
                  <span>{nick}</span>
                  {graduate.is_valedictorian && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{lang === 'ar' ? 'أوائل الدفعة' : 'Class Valedictorian'}</span>
                    </>
                  )}
                </div>
                <h3 className="font-display font-bold text-[1.85em] leading-tight text-[var(--text-primary)]">
                  {name}
                </h3>
              </div>
            );

          case 'department_ribbon':
            return (
              <div key={block.id} data-s2-block className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold" style={{ color: dept?.accent_color || accentColor }}>
                  {graduate.department_code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{dept ? (lang === 'ar' ? dept.name_ar : dept.name_en) : graduate.department_code}</span>
              </div>
            );

          case 'specialization_gpa':
            return (
              <div
                key={block.id}
                data-s2-block
                className="p-4 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-hairline)]"
              >
                <div className="text-xs text-[var(--text-muted)] mb-1">{blockTitle}</div>
                <div className="font-semibold text-[var(--text-primary)]">{spec}</div>
                <div className="text-xs mt-1.5 font-medium tabular-nums" style={{ color: accentColor }}>
                  {honors}
                </div>
              </div>
            );

          case 'graduation_project':
            return (
              <div
                key={block.id}
                data-s2-block
                className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
              >
                <div className="text-xs text-[var(--text-muted)] mb-1">{blockTitle}</div>
                <div className="font-semibold text-[1.06em] text-[var(--text-primary)] mb-1.5">{projTitle}</div>
                <p className="text-[0.86em] text-[var(--text-secondary)] leading-relaxed">{projSum}</p>
              </div>
            );

          case 'tech_stack_chips':
            if (!graduate.tech_stack.length) return null;
            return (
              <div key={block.id} data-s2-block className="text-xs text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)] me-2">{blockTitle}:</span>
                <span className="font-mono-tabular text-[var(--text-primary)]">
                  {graduate.tech_stack.join(' · ')}
                </span>
              </div>
            );

          case 'favorite_quote':
            if (!quote) return null;
            return (
              <blockquote
                key={block.id}
                data-s2-block
                className="p-4 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-hairline)] italic text-[0.94em] text-[var(--text-primary)] leading-relaxed"
              >
                “{quote}”
              </blockquote>
            );

          case 'achievement_badges':
            if (!graduate.achievements.length) return null;
            return (
              <div key={block.id} data-s2-block>
                <div className="text-xs text-[var(--text-muted)] mb-1.5">{blockTitle}</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium" style={{ color: accentColor }}>
                  {graduate.achievements.map((ach, i) => (
                    <span key={i}>
                      {i > 0 && <span className="me-3 text-[var(--text-muted)]">·</span>}
                      {ach}
                    </span>
                  ))}
                </div>
              </div>
            );

          case 'mentor_dedication':
            if (!dedication) return null;
            return (
              <div key={block.id} data-s2-block className="text-xs text-[var(--text-secondary)] pt-1">
                <span className="text-[var(--text-muted)] me-2">{blockTitle}:</span>
                <span>{dedication}</span>
              </div>
            );

          case 'custom_field_grid':
            if (!activeCustomFields.length) return null;
            return (
              <div
                key={block.id}
                data-s2-block
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
              >
                {activeCustomFields.map((field) => {
                  const val = graduate.custom_fields[field.field_key];
                  return (
                    <div
                      key={field.id}
                      className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
                    >
                      <div className="text-[11px] text-[var(--text-muted)] mb-0.5">
                        {lang === 'ar' ? field.label_ar : field.label_en}
                      </div>
                      {field.field_type === 'url' ? (
                        <a
                          href={val}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium underline"
                          style={{ color: accentColor }}
                        >
                          {val}
                        </a>
                      ) : (
                        <div
                          className="text-xs font-semibold"
                          style={{ color: field.field_type === 'badge' ? accentColor : 'var(--text-primary)' }}
                        >
                          {val}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );

          case 'multi_photo_strip': {
            const photos = (graduate.gallery_photos || []).slice(0, Math.max(1, visiblePhotosLimit));
            if (!photos.length) return null;
            return (
              <div key={block.id} data-s2-block>
                <div className="text-xs text-[var(--text-muted)] mb-2">{blockTitle}</div>
                <div className="grid grid-cols-3 gap-2.5">
                  {photos.map((url, idx) => (
                    <div key={idx} className="aspect-[4/3] rounded-lg overflow-hidden border border-[var(--border-hairline)]">
                      <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          case 'custom_text_block': {
            const body =
              lang === 'ar'
                ? String(block.config.body_ar || '')
                : String(block.config.body_en || '');
            if (!body) return null;
            return (
              <div
                key={block.id}
                data-s2-block
                className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs text-[var(--text-secondary)] leading-relaxed"
              >
                <div className="font-semibold mb-1" style={{ color: accentColor }}>
                  {blockTitle}
                </div>
                <div>{body}</div>
              </div>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
};

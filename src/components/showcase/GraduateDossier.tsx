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
  visiblePhotosLimit?: number;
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
      durationMs: Math.min(transitionMs, 760),
      staggerMs: 42,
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

  // Fields not already rendered via dedicated custom_field_block entries
  const blockFieldKeys = new Set(
    blocks.filter((b) => b.block_type === 'custom_field_block' && b.field_key).map((b) => b.field_key!)
  );
  const activeCustomFields = customFields
    .filter((f) => f.is_visible && !blockFieldKeys.has(f.field_key) && graduate.custom_fields[f.field_key])
    .sort((a, b) => a.display_order - b.display_order);

  return (
    <div
      ref={containerRef}
      className="divide-y divide-[var(--border-hairline)]"
      style={{ fontSize: `${Math.max(0.85, Math.min(1.28, textScale))}rem` }}
    >
      {visibleBlocks.map((block, index) => {
        const blockTitle = lang === 'ar' ? block.title_ar : block.title_en;
        const padClass = index === 0 ? 'pb-5' : 'py-5';

        switch (block.block_type) {
          case 'hero_portrait':
            return (
              <div key={block.id} data-s2-block className={padClass}>
                <div className="relative rounded-xl overflow-hidden border border-[var(--border-hairline)] aspect-[4/3] max-h-[340px]">
                  <img
                    src={graduate.photo_url}
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    style={{ objectPosition: `${graduate.focal_x}% ${graduate.focal_y}%` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-3.5 start-4 text-xs font-mono-tabular" style={{ color: accentColor }}>
                    #{graduate.stage_number} · {graduate.department_code}
                  </div>
                </div>
              </div>
            );

          case 'identity_header':
            return (
              <div key={block.id} data-s2-block className={padClass}>
                <div
                  className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular tracking-wider mb-2.5"
                  style={{ color: accentColor }}
                >
                  <span>#{graduate.stage_number}</span>
                  {nick && (
                    <>
                      <span className="opacity-50" aria-hidden="true">·</span>
                      <span>{nick}</span>
                    </>
                  )}
                  {graduate.is_valedictorian && (
                    <>
                      <span className="opacity-50" aria-hidden="true">·</span>
                      <span>{lang === 'ar' ? 'أوائل الدفعة' : 'Top of Class'}</span>
                    </>
                  )}
                </div>
                <h3
                  className="font-display font-bold text-[2.1em] leading-[1.12] tracking-tight text-[var(--text-primary)]"
                  style={{ textWrap: 'balance' }}
                >
                  {name}
                </h3>
              </div>
            );

          case 'department_ribbon':
            return (
              <div key={block.id} data-s2-block className="py-3.5 flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)]">{blockTitle}:</span>
                <span className="font-mono-tabular font-semibold tracking-wider" style={{ color: dept?.accent_color || accentColor }}>
                  {graduate.department_code}
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">/</span>
                <span>{dept ? (lang === 'ar' ? dept.name_ar : dept.name_en) : graduate.department_code}</span>
              </div>
            );

          case 'specialization_gpa':
            if (!spec && !honors) return null;
            return (
              <div key={block.id} data-s2-block className={`${padClass} grid grid-cols-1 sm:grid-cols-2 gap-4`}>
                {spec && (
                  <div>
                    <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1">{blockTitle}</div>
                    <div className="font-semibold text-[0.98em] text-[var(--text-primary)]">{spec}</div>
                  </div>
                )}
                {honors && (
                  <div>
                    <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1">
                      {lang === 'ar' ? 'التقدير' : 'GPA / Standing'}
                    </div>
                    <div className="text-[0.92em] font-semibold tabular-nums" style={{ color: accentColor }}>
                      {honors}
                    </div>
                  </div>
                )}
              </div>
            );

          case 'graduation_project':
            if (!projTitle && !projSum) return null;
            return (
              <div key={block.id} data-s2-block className={padClass}>
                <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1.5">{blockTitle}</div>
                {projTitle && (
                  <div className="font-display font-semibold text-[1.15em] text-[var(--text-primary)] mb-2 leading-snug">
                    {projTitle}
                  </div>
                )}
                {projSum && (
                  <p className="text-[0.88em] text-[var(--text-secondary)] leading-[1.68]">{projSum}</p>
                )}
              </div>
            );

          case 'tech_stack_chips':
            if (!graduate.tech_stack.length) return null;
            return (
              <div key={block.id} data-s2-block className="py-4">
                <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1.5">{blockTitle}</div>
                <div className="text-xs font-mono-tabular text-[var(--text-primary)] leading-relaxed">
                  {graduate.tech_stack.join('  ·  ')}
                </div>
              </div>
            );

          case 'favorite_quote':
            if (!quote) return null;
            return (
              <div key={block.id} data-s2-block className={padClass}>
                <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1.5">{blockTitle}</div>
                <blockquote className="font-display italic text-[1.02em] text-[var(--text-primary)] leading-[1.65]">
                  “{quote}”
                </blockquote>
              </div>
            );

          case 'achievement_badges':
            if (!graduate.achievements.length) return null;
            return (
              <div key={block.id} data-s2-block className="py-4">
                <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-2">{blockTitle}</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs font-medium" style={{ color: accentColor }}>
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
              <div key={block.id} data-s2-block className="py-4 text-xs text-[var(--text-secondary)] leading-relaxed">
                <span className="text-[var(--text-muted)] me-2">{blockTitle}:</span>
                <span className="text-[var(--text-primary)]">{dedication}</span>
              </div>
            );

          case 'custom_field_block': {
            const fKey = block.field_key || block.block_key;
            const val = (graduate.custom_fields?.[fKey] || '').trim();
            if (!val) return null;
            const fType = block.field_type || 'text';
            return (
              <div key={block.id} data-s2-block className="py-4">
                <div className="text-[11px] tracking-wider text-[var(--text-muted)] mb-1">{blockTitle}</div>
                {fType === 'url' ? (
                  <a
                    href={val.startsWith('http') ? val : `https://${val}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium underline underline-offset-4 break-all"
                    style={{ color: accentColor }}
                  >
                    {val}
                  </a>
                ) : fType === 'paragraph' ? (
                  <p className="text-[0.9em] text-[var(--text-secondary)] leading-relaxed">{val}</p>
                ) : (
                  <div
                    className="text-[0.95em] font-semibold"
                    style={{ color: fType === 'badge' ? accentColor : 'var(--text-primary)' }}
                  >
                    {val}
                  </div>
                )}
              </div>
            );
          }

          case 'custom_field_grid':
            if (!activeCustomFields.length) return null;
            return (
              <div key={block.id} data-s2-block className={`${padClass} grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4`}>
                {activeCustomFields.map((field) => {
                  const val = graduate.custom_fields[field.field_key];
                  return (
                    <div key={field.id}>
                      <div className="text-[11px] text-[var(--text-muted)] mb-0.5">
                        {lang === 'ar' ? field.label_ar : field.label_en}
                      </div>
                      {field.field_type === 'url' ? (
                        <a
                          href={val.startsWith('http') ? val : `https://${val}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium underline underline-offset-4 break-all"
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

          case 'custom_text_block': {
            const body =
              lang === 'ar'
                ? String(block.config.body_ar || '')
                : String(block.config.body_en || '');
            if (!body) return null;
            return (
              <div key={block.id} data-s2-block className={`${padClass} text-xs text-[var(--text-secondary)] leading-relaxed`}>
                <div className="font-semibold mb-1.5" style={{ color: accentColor }}>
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

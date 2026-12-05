import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  ANIMATION_PRESETS,
  INITIAL_SECTION2_BLOCKS,
  INITIAL_SECTION2_FIELDS,
  SECTION2_LAYOUT_PRESETS,
} from '../../data/seedData';
import type {
  AnimationPresetKey,
  Lang,
  PortalState,
  Section2Block,
  Section2BlockType,
  Section2CustomField,
  Section2LayoutKey,
} from '../../types';

interface AdminSection2BuilderTabProps {
  state: PortalState;
  lang: Lang;
  onUpdate: (updater: (prev: PortalState) => PortalState) => Promise<void>;
  onToast: (msg: string) => void;
}

const BUILTIN_SECTION_LIBRARY: {
  block_type: Section2BlockType;
  block_key: string;
  title_ar: string;
  title_en: string;
}[] = [
  { block_type: 'department_ribbon', block_key: 'department_ribbon', title_ar: 'القسم', title_en: 'Department' },
  { block_type: 'specialization_gpa', block_key: 'specialization_gpa', title_ar: 'التخصص والتقدير', title_en: 'Track & GPA' },
  { block_type: 'graduation_project', block_key: 'graduation_project', title_ar: 'مشروع التخرج', title_en: 'Graduation Project' },
  { block_type: 'tech_stack_chips', block_key: 'tech_stack_chips', title_ar: 'المهارات والأدوات', title_en: 'Skills & Tools' },
  { block_type: 'favorite_quote', block_key: 'favorite_quote', title_ar: 'كلمة الخريج', title_en: 'Graduate Word' },
  { block_type: 'achievement_badges', block_key: 'achievement_badges', title_ar: 'الإنجازات', title_en: 'Achievements' },
  { block_type: 'mentor_dedication', block_key: 'mentor_dedication', title_ar: 'إهداء وشكر', title_en: 'Dedication' },
];

export const AdminSection2BuilderTab: React.FC<AdminSection2BuilderTabProps> = ({
  state,
  lang,
  onUpdate,
  onToast,
}) => {
  const [newTitleAr, setNewTitleAr] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newStyle, setNewStyle] = useState<Section2CustomField['field_type']>('text');

  const sortedBlocks = [...state.section2Blocks].sort((a, b) => a.display_order - b.display_order);

  const missingBuiltins = BUILTIN_SECTION_LIBRARY.filter(
    (item) => !state.section2Blocks.some((b) => b.block_type === item.block_type)
  );

  const moveBlock = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= sortedBlocks.length) return;
    const copy = [...sortedBlocks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((b, i) => ({ ...b, display_order: i + 1 }));
    onUpdate((prev) => ({ ...prev, section2Blocks: reordered }));
  };

  const addCustomStudentSection = (e: React.FormEvent) => {
    e.preventDefault();
    const ar = newTitleAr.trim();
    const en = newTitleEn.trim() || ar;
    if (!ar && !en) return;

    const slugBase = (en || ar)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const uniqueKey = slugBase && slugBase.length >= 2 ? `${slugBase}_${Date.now() % 1000}` : `sec_${Date.now() % 10000}`;

    onUpdate((prev) => {
      const nextBlockId = Math.max(0, ...prev.section2Blocks.map((b) => b.id)) + 1;
      const nextFieldId = Math.max(0, ...prev.section2Fields.map((f) => f.id)) + 1;

      const newBlock: Section2Block = {
        id: nextBlockId,
        block_key: `cf_${uniqueKey}`,
        block_type: 'custom_field_block',
        field_key: uniqueKey,
        field_type: newStyle,
        title_ar: ar || en,
        title_en: en || ar,
        display_order: prev.section2Blocks.length + 1,
        is_visible: true,
        animation_preset: 'monolith_rise',
        span_cols: 2,
        config: {},
      };

      const newField: Section2CustomField = {
        id: nextFieldId,
        field_key: uniqueKey,
        label_ar: ar || en,
        label_en: en || ar,
        field_type: newStyle,
        display_order: prev.section2Fields.length + 1,
        is_visible: true,
      };

      return {
        ...prev,
        section2Blocks: [...prev.section2Blocks, newBlock],
        section2Fields: [...prev.section2Fields, newField],
      };
    });

    setNewTitleAr('');
    setNewTitleEn('');
    onToast(
      lang === 'ar'
        ? `تمت إضافة القسم "${ar || en}" لبطاقة كل طالب`
        : `Added "${en || ar}" section to student cards`
    );
  };

  const restoreBuiltinSection = (preset: (typeof BUILTIN_SECTION_LIBRARY)[number]) => {
    onUpdate((prev) => {
      const nextBlockId = Math.max(0, ...prev.section2Blocks.map((b) => b.id)) + 1;
      return {
        ...prev,
        section2Blocks: [
          ...prev.section2Blocks,
          {
            id: nextBlockId,
            block_key: preset.block_key,
            block_type: preset.block_type,
            title_ar: preset.title_ar,
            title_en: preset.title_en,
            display_order: prev.section2Blocks.length + 1,
            is_visible: true,
            animation_preset: 'monolith_rise',
            span_cols: 2,
            config: {},
          },
        ],
      };
    });
    onToast(lang === 'ar' ? `تمت إضافة قسم "${preset.title_ar}"` : `Added "${preset.title_en}"`);
  };

  const updateBlockTitle = (block: Section2Block, field: 'title_ar' | 'title_en', value: string) => {
    onUpdate((prev) => ({
      ...prev,
      section2Blocks: prev.section2Blocks.map((b) =>
        b.id === block.id ? { ...b, [field]: value } : b
      ),
      section2Fields:
        block.block_type === 'custom_field_block' && block.field_key
          ? prev.section2Fields.map((f) =>
              f.field_key === block.field_key
                ? { ...f, [field === 'title_ar' ? 'label_ar' : 'label_en']: value }
                : f
            )
          : prev.section2Fields,
    }));
  };

  const deleteBlock = (block: Section2Block) => {
    if (block.block_type === 'identity_header') return;
    onUpdate((prev) => ({
      ...prev,
      section2Blocks: prev.section2Blocks
        .filter((b) => b.id !== block.id)
        .map((b, i) => ({ ...b, display_order: i + 1 })),
      section2Fields:
        block.block_type === 'custom_field_block' && block.field_key
          ? prev.section2Fields.filter((f) => f.field_key !== block.field_key)
          : prev.section2Fields,
    }));
    onToast(lang === 'ar' ? `تم حذف قسم "${block.title_ar}"` : `Removed "${block.title_en}"`);
  };

  const resetDefaults = () => {
    onUpdate((prev) => ({
      ...prev,
      section2Blocks: structuredClone(INITIAL_SECTION2_BLOCKS),
      section2Fields: structuredClone(INITIAL_SECTION2_FIELDS),
    }));
    onToast(lang === 'ar' ? 'تم استرجاع الأقسام الافتراضية' : 'Restored default student sections');
  };

  const blockTypeTag = (type: Section2BlockType) => {
    if (type === 'identity_header') return lang === 'ar' ? 'أساسي' : 'Core';
    if (type === 'custom_field_block') return lang === 'ar' ? 'قسم مخصص' : 'Custom';
    if (type === 'custom_text_block') return lang === 'ar' ? 'نص ثابت' : 'Static';
    return lang === 'ar' ? 'قسم قياسي' : 'Built-in';
  };

  return (
    <div className="space-y-6">
      {/* 1. Unified Dynamic Student Profile Sections Manager */}
      <div className="surface-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {lang === 'ar' ? 'أقسام بطاقة كل طالب (تعديل، إضافة، وحذف بحرية)' : 'Student Card Sections (Add, Rename & Remove Freely)'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              {lang === 'ar'
                ? 'غيّر أسماء الأقسام زي ما تحب، شيل أي قسم مش محتاجه (مثل التخصص أو المشروع أو المهارات)، أو أضف أقسام جديدة وهتظهر فوراً في نموذج كل طالب وعلى الشاشة.'
                : 'Rename any section, remove sections you do not need, or add brand-new sections—changes sync immediately to every student form and the live showcase.'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--gold-400)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'استرجاع الافتراضي' : 'Reset Defaults'}</span>
          </button>
        </div>

        {/* Add Brand-New Custom Student Section */}
        <form
          onSubmit={addCustomStudentSection}
          className="p-4 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-strong)]/40 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-4">
            <label className="block text-[11px] text-[var(--gold-400)] font-medium mb-1">
              {lang === 'ar' ? 'اسم القسم الجديد (عربي)' : 'New Section Title (AR)'}
            </label>
            <input
              type="text"
              value={newTitleAr}
              onChange={(e) => setNewTitleAr(e.target.value)}
              placeholder={lang === 'ar' ? 'مثال: الشركة الحالية، الدكتور المشرف، لينكدإن...' : 'e.g. Current Company, LinkedIn...'}
              className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-400)]"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'الاسم بالإنجليزي (اختياري)' : 'English Title (optional)'}
            </label>
            <input
              type="text"
              value={newTitleEn}
              onChange={(e) => setNewTitleEn(e.target.value)}
              placeholder="e.g. Company / Advisor"
              className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold-400)]"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'شكل العرض' : 'Display Style'}
            </label>
            <select
              value={newStyle}
              onChange={(e) => setNewStyle(e.target.value as Section2CustomField['field_type'])}
              className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="text">{lang === 'ar' ? 'نص واضح' : 'Standard Text'}</option>
              <option value="badge">{lang === 'ar' ? 'نص مميز باللون الذهبي' : 'Gold Highlight'}</option>
              <option value="paragraph">{lang === 'ar' ? 'فقرة نصية أطول' : 'Paragraph'}</option>
              <option value="url">{lang === 'ar' ? 'رابط (URL)' : 'Clickable Link'}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إضافة قسم' : 'Add Section'}</span>
            </button>
          </div>
        </form>

        {/* Restore Any Removed Built-In Section */}
        {missingBuiltins.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] text-[var(--text-muted)]">
              {lang === 'ar' ? 'أقسام جاهزة يمكنك إضافتها:' : 'Quick-add standard sections:'}
            </span>
            {missingBuiltins.map((preset) => (
              <button
                key={preset.block_key}
                type="button"
                onClick={() => restoreBuiltinSection(preset)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--gold-400)] hover:text-[var(--gold-300)] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{lang === 'ar' ? preset.title_ar : preset.title_en}</span>
              </button>
            ))}
          </div>
        )}

        {/* Active Sections List */}
        <div className="space-y-2.5">
          {sortedBlocks.map((block, idx) => {
            const isCore = block.block_type === 'identity_header';
            return (
              <div
                key={block.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center p-3.5 rounded-xl bg-[var(--bg-elevated)]/55 border border-[var(--border-hairline)]"
              >
                <div className="lg:col-span-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveBlock(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded bg-[var(--bg-surface)] disabled:opacity-30 cursor-pointer"
                    aria-label="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(idx, 1)}
                    disabled={idx === sortedBlocks.length - 1}
                    className="p-1.5 rounded bg-[var(--bg-surface)] disabled:opacity-30 cursor-pointer"
                    aria-label="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono-tabular text-[var(--gold-400)] ms-1">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-muted)]">
                    {blockTypeTag(block.block_type)}
                  </span>
                </div>

                <div className="lg:col-span-3">
                  <input
                    type="text"
                    value={block.title_ar}
                    onChange={(e) => updateBlockTitle(block, 'title_ar', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    placeholder="عنوان القسم بالعربي"
                  />
                </div>

                <div className="lg:col-span-3">
                  <input
                    type="text"
                    value={block.title_en}
                    onChange={(e) => updateBlockTitle(block, 'title_en', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    placeholder="English Title"
                  />
                </div>

                <div className="lg:col-span-2">
                  <select
                    value={block.animation_preset}
                    onChange={(e) =>
                      onUpdate((prev) => ({
                        ...prev,
                        section2Blocks: prev.section2Blocks.map((b) =>
                          b.id === block.id
                            ? { ...b, animation_preset: e.target.value as AnimationPresetKey }
                            : b
                        ),
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    {ANIMATION_PRESETS.map((p) => (
                      <option key={p.key} value={p.key}>
                        {lang === 'ar' ? p.name_ar : p.name_en}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2 flex items-center justify-end gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={block.is_visible}
                      onChange={(e) =>
                        onUpdate((prev) => ({
                          ...prev,
                          section2Blocks: prev.section2Blocks.map((b) =>
                            b.id === block.id ? { ...b, is_visible: e.target.checked } : b
                          ),
                        }))
                      }
                      className="accent-[var(--gold-400)]"
                    />
                    <span>{lang === 'ar' ? 'ظاهر' : 'Show'}</span>
                  </label>

                  {!isCore && (
                    <button
                      type="button"
                      onClick={() => deleteBlock(block)}
                      className="p-1.5 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                      title={lang === 'ar' ? 'حذف هذا القسم' : 'Delete Section'}
                      aria-label="Delete Section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Section 2 Display Layout & Typography */}
      <div className="surface-panel rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
            {lang === 'ar' ? 'شكل عرض الطلاب في القسم الثاني' : 'Student Stage Layout & Styling'}
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {lang === 'ar'
              ? 'اختر قالب العرض الافتراضي (مثل الحلزون ثلاثي الأبعاد 3D) واضبط الألوان وحجم الخط.'
              : 'Pick the default showcase layout (such as 3D Helical Spiral) and adjust stage colors and type scale.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {SECTION2_LAYOUT_PRESETS.map((preset) => {
            const active = state.settings.sec2_layout === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() =>
                  onUpdate((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, sec2_layout: preset.key as Section2LayoutKey },
                  }))
                }
                className={`p-4 rounded-xl text-start border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--gold-400)] bg-[var(--gold-400)]/10'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/50 hover:border-[var(--border-subtle)]'
                }`}
              >
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {lang === 'ar' ? preset.name_ar : preset.name_en}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1">
                  {lang === 'ar' ? preset.desc_ar : preset.desc_en}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[var(--border-hairline)]">
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'لون الخلفية' : 'Background Color'}
            </label>
            <input
              type="color"
              value={state.settings.sec2_bg_color}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, sec2_bg_color: e.target.value },
                }))
              }
              className="w-full h-9 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'اللون المميز' : 'Accent Color'}
            </label>
            <input
              type="color"
              value={state.settings.sec2_accent_color}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, sec2_accent_color: e.target.value },
                }))
              }
              className="w-full h-9 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'حجم الخط' : 'Font Scale'} ({state.settings.sec2_text_scale.toFixed(2)}x)
            </label>
            <input
              type="range"
              min={0.85}
              max={1.3}
              step={0.05}
              value={state.settings.sec2_text_scale}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, sec2_text_scale: Number(e.target.value) },
                }))
              }
              className="w-full accent-[var(--gold-400)] mt-2"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'سرعة الانتقال (ms)' : 'Transition Speed (ms)'}
            </label>
            <input
              type="number"
              min={200}
              max={1800}
              step={50}
              value={state.settings.sec2_transition_ms}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, sec2_transition_ms: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

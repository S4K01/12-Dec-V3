import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { ANIMATION_PRESETS, SECTION2_LAYOUT_PRESETS } from '../../data/seedData';
import type {
  AnimationPresetKey,
  Lang,
  PortalState,
  Section2CustomField,
  Section2LayoutKey,
} from '../../types';

interface AdminSection2BuilderTabProps {
  state: PortalState;
  lang: Lang;
  onUpdate: (updater: (prev: PortalState) => PortalState) => Promise<void>;
  onToast: (msg: string) => void;
}

export const AdminSection2BuilderTab: React.FC<AdminSection2BuilderTabProps> = ({
  state,
  lang,
  onUpdate,
  onToast,
}) => {
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldAr, setNewFieldAr] = useState('');
  const [newFieldEn, setNewFieldEn] = useState('');
  const [newFieldType, setNewFieldType] = useState<Section2CustomField['field_type']>('badge');

  const sortedBlocks = [...state.section2Blocks].sort((a, b) => a.display_order - b.display_order);
  const sortedFields = [...state.section2Fields].sort((a, b) => a.display_order - b.display_order);

  const moveBlock = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= sortedBlocks.length) return;
    const copy = [...sortedBlocks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((b, i) => ({ ...b, display_order: i + 1 }));
    onUpdate((prev) => ({ ...prev, section2Blocks: reordered }));
  };

  const addCustomBlock = () => {
    const nextId = Math.max(0, ...state.section2Blocks.map((b) => b.id)) + 1;
    onUpdate((prev) => ({
      ...prev,
      section2Blocks: [
        ...prev.section2Blocks,
        {
          id: nextId,
          block_key: `custom_block_${nextId}`,
          block_type: 'custom_text_block',
          title_ar: 'كتلة إضافية مخصصة',
          title_en: 'Custom Stage Block',
          display_order: prev.section2Blocks.length + 1,
          is_visible: true,
          animation_preset: 'monolith_rise',
          span_cols: 2,
          config: {
            body_ar: 'نص تهنئة أو معلومة إضافية تظهر على الشاشة العملاقة.',
            body_en: 'Custom announcement copy rendered live on the stage showcase.',
          },
        },
      ],
    }));
    onToast(lang === 'ar' ? 'تمت إضافة كتلة جديدة' : 'Custom block added');
  };

  const addCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    const key = newFieldKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!key || !newFieldEn.trim()) return;
    const nextId = Math.max(0, ...state.section2Fields.map((f) => f.id)) + 1;
    onUpdate((prev) => ({
      ...prev,
      section2Fields: [
        ...prev.section2Fields,
        {
          id: nextId,
          field_key: key,
          label_ar: newFieldAr.trim() || newFieldEn.trim(),
          label_en: newFieldEn.trim(),
          field_type: newFieldType,
          display_order: prev.section2Fields.length + 1,
          is_visible: true,
        },
      ],
    }));
    setNewFieldKey('');
    setNewFieldAr('');
    setNewFieldEn('');
    onToast(lang === 'ar' ? 'تمت إضافة الحقل المخصص' : 'Custom graduate field created');
  };

  return (
    <div className="space-y-6">
      {/* 1. Layout Template & Visual Styling Controls */}
      <div className="surface-panel rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
            {lang === 'ar' ? 'قالب القسم الثاني والتنسيق البصري' : 'Section 2 Layout Template & Visual Styling'}
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {lang === 'ar'
              ? 'اختر القالب الافتراضي وتحكم بالألوان وحجم الخط وسرعة الانتقالات فوراً'
              : 'Choose default template and tune stage colors, typography scale, and transition timing'}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-3 border-t border-[var(--border-hairline)]">
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'لون الخلفية' : 'Background Hex'}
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
              {lang === 'ar' ? 'لون الذهب المميز' : 'Accent Gold Hex'}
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
              {lang === 'ar' ? 'مقياس الخط' : 'Type Scale'} ({state.settings.sec2_text_scale.toFixed(2)}x)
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
              {lang === 'ar' ? 'عدد الصور بشريط الذكريات' : 'Strip Photos'}
            </label>
            <input
              type="number"
              min={1}
              max={6}
              value={state.settings.sec2_visible_photos}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, sec2_visible_photos: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              {lang === 'ar' ? 'مدة الانتقال (ms)' : 'Transition (ms)'}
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

      {/* 2. Modular Blocks Order, Titles & Per-Block GSAP Presets */}
      <div className="surface-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {lang === 'ar' ? 'باني كتل القسم الثاني (الترتيب والإظهار والحركة)' : 'Modular Sub-Section Blocks Builder'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {lang === 'ar'
                ? 'أعد ترتيب الكتل وعدّل عناوينها واختر حركة GSAP لكل كتلة على حدة'
                : 'Reorder blocks, rename bilingual titles, toggle visibility, and assign per-block GSAP animations'}
            </p>
          </div>
          <button
            type="button"
            onClick={addCustomBlock}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'إضافة كتلة نصية مخصصة' : 'Add Custom Block'}</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {sortedBlocks.map((block, idx) => (
            <div
              key={block.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-hairline)]"
            >
              <div className="lg:col-span-2 flex items-center gap-2">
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
                <span className="text-xs font-mono-tabular text-[var(--gold-400)]">
                  #{block.display_order}
                </span>
              </div>

              <div className="lg:col-span-3">
                <input
                  type="text"
                  value={block.title_ar}
                  onChange={(e) =>
                    onUpdate((prev) => ({
                      ...prev,
                      section2Blocks: prev.section2Blocks.map((b) =>
                        b.id === block.id ? { ...b, title_ar: e.target.value } : b
                      ),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                  placeholder="Arabic Title"
                />
              </div>

              <div className="lg:col-span-3">
                <input
                  type="text"
                  value={block.title_en}
                  onChange={(e) =>
                    onUpdate((prev) => ({
                      ...prev,
                      section2Blocks: prev.section2Blocks.map((b) =>
                        b.id === block.id ? { ...b, title_en: e.target.value } : b
                      ),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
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
                  className="w-full px-2 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                >
                  {ANIMATION_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name_en}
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
                  <span>{lang === 'ar' ? 'ظاهر' : 'Visible'}</span>
                </label>
                {block.block_type === 'custom_text_block' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate((prev) => ({
                        ...prev,
                        section2Blocks: prev.section2Blocks.filter((b) => b.id !== block.id),
                      }))
                    }
                    className="p-1.5 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                    aria-label="Delete Block"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Dynamic Custom Graduate Fields Builder */}
      <div className="surface-panel rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
          {lang === 'ar' ? 'الحقول المخصصة الديناميكية للخريجين' : 'Dynamic Custom Graduate Fields'}
        </h3>

        <form onSubmit={addCustomField} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            type="text"
            value={newFieldKey}
            onChange={(e) => setNewFieldKey(e.target.value)}
            placeholder="field_key (e.g. github)"
            className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
          />
          <input
            type="text"
            value={newFieldAr}
            onChange={(e) => setNewFieldAr(e.target.value)}
            placeholder={lang === 'ar' ? 'التسمية بالعربية' : 'Arabic Label'}
            className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
          />
          <input
            type="text"
            value={newFieldEn}
            onChange={(e) => setNewFieldEn(e.target.value)}
            placeholder="English Label"
            className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
          />
          <select
            value={newFieldType}
            onChange={(e) => setNewFieldType(e.target.value as Section2CustomField['field_type'])}
            className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
          >
            <option value="badge">Gold Highlight</option>
            <option value="text">Text</option>
            <option value="url">Clickable URL</option>
            <option value="paragraph">Paragraph</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer">
            {lang === 'ar' ? 'إضافة حقل' : 'Add Field'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sortedFields.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-hairline)]"
            >
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {lang === 'ar' ? f.label_ar : f.label_en}
                </div>
                <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  {f.field_key} · {f.field_type}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={f.is_visible}
                    onChange={(e) =>
                      onUpdate((prev) => ({
                        ...prev,
                        section2Fields: prev.section2Fields.map((x) =>
                          x.id === f.id ? { ...x, is_visible: e.target.checked } : x
                        ),
                      }))
                    }
                    className="accent-[var(--gold-400)]"
                  />
                  <span>{lang === 'ar' ? 'مفعّل' : 'Active'}</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate((prev) => ({
                      ...prev,
                      section2Fields: prev.section2Fields.filter((x) => x.id !== f.id),
                    }))
                  }
                  className="p-1.5 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                  aria-label="Delete Field"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

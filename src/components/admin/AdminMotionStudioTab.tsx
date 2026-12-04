import React, { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { ANIMATION_PRESETS } from '../../data/seedData';
import type { AnimationPresetKey, AnimationZoneConfig, Lang, PortalState } from '../../types';
import { animateElementsWithPreset } from '../../lib/gsapMotion';

interface AdminMotionStudioTabProps {
  state: PortalState;
  lang: Lang;
  isRtl: boolean;
  onUpdate: (updater: (prev: PortalState) => PortalState) => Promise<void>;
}

const EASINGS = [
  'power2.out',
  'power3.out',
  'power4.out',
  'expo.out',
  'back.out(1.4)',
  'elastic.out(1, 0.5)',
  'sine.out',
];

export const AdminMotionStudioTab: React.FC<AdminMotionStudioTabProps> = ({
  state,
  lang,
  isRtl,
  onUpdate,
}) => {
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const [lastPreviewName, setLastPreviewName] = useState<string>('');

  const runPreview = (zone: AnimationZoneConfig) => {
    setLastPreviewName(lang === 'ar' ? zone.label_ar : zone.label_en);
    const container = previewStageRef.current;
    if (!container) return;
    const cards = container.querySelectorAll('[data-preview-card]');
    animateElementsWithPreset(cards, zone.preset_key, {
      durationMs: zone.duration_ms,
      staggerMs: zone.stagger_ms,
      delayMs: zone.delay_ms,
      intensity: zone.intensity,
      easing: zone.easing,
      isRtl,
    });
  };

  const patchZone = (sectionKey: string, patch: Partial<AnimationZoneConfig>) => {
    onUpdate((prev) => ({
      ...prev,
      animations: prev.animations.map((a) =>
        a.section_key === sectionKey ? { ...a, ...patch } : a
      ),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Live Interactive GSAP Preview Stage */}
      <div className="surface-panel hairline-gold rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {lang === 'ar' ? 'مسرح المعاينة الفورية لحركات GSAP (20 نمطاً)' : 'Live Interactive GSAP Choreography Stage (20 Presets)'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {lastPreviewName
                ? `${lang === 'ar' ? 'آخر معاينة:' : 'Last previewed:'} ${lastPreviewName}`
                : lang === 'ar'
                ? 'اضغط زر معاينة بجانب أي منطقة لاختبار الحركة فوراً'
                : 'Click Preview on any zone below to test duration, stagger, intensity, and easing live'}
            </p>
          </div>
        </div>

        <div ref={previewStageRef} className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              data-preview-card
              className="rounded-xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-center"
            >
              <div className="text-xs font-mono-tabular text-[var(--gold-400)] mb-1">STAGE #00{n}</div>
              <div className="font-display font-bold text-base text-[var(--text-primary)]">12/DEC</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1">GSAP Motion Cue</div>
            </div>
          ))}
        </div>
      </div>

      {/* All 14 Independently Configurable Motion Zones */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {state.animations.map((zone) => (
          <div
            key={zone.section_key}
            className="surface-panel rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {lang === 'ar' ? zone.label_ar : zone.label_en}
                </div>
                <div className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  {zone.section_key}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zone.enabled}
                    onChange={(e) => patchZone(zone.section_key, { enabled: e.target.checked })}
                    className="accent-[var(--gold-400)]"
                  />
                  <span>{lang === 'ar' ? 'مفعّل' : 'On'}</span>
                </label>
                <button
                  type="button"
                  onClick={() => runPreview(zone)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'معاينة' : 'Preview'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="col-span-2 sm:col-span-2">
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">Preset</label>
                <select
                  value={zone.preset_key}
                  onChange={(e) =>
                    patchZone(zone.section_key, { preset_key: e.target.value as AnimationPresetKey })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                >
                  {ANIMATION_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {lang === 'ar' ? p.name_ar : p.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">Easing</label>
                <select
                  value={zone.easing}
                  onChange={(e) => patchZone(zone.section_key, { easing: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                >
                  {EASINGS.map((ease) => (
                    <option key={ease} value={ease}>
                      {ease}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">Duration (ms)</label>
                <input
                  type="number"
                  min={150}
                  max={2500}
                  step={50}
                  value={zone.duration_ms}
                  onChange={(e) => patchZone(zone.section_key, { duration_ms: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">Stagger (ms)</label>
                <input
                  type="number"
                  min={0}
                  max={400}
                  step={10}
                  value={zone.stagger_ms}
                  onChange={(e) => patchZone(zone.section_key, { stagger_ms: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">Intensity</label>
                <input
                  type="number"
                  min={0.4}
                  max={2.0}
                  step={0.1}
                  value={zone.intensity}
                  onChange={(e) => patchZone(zone.section_key, { intensity: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

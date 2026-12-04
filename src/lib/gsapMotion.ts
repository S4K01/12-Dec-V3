import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { AnimationPresetKey, AnimationZoneConfig } from '../types';

gsap.registerPlugin(ScrollTrigger);

export function getPresetTweenVars(
  preset: AnimationPresetKey,
  intensity = 1,
  isRtl = false
): { from: gsap.TweenVars; to: gsap.TweenVars } {
  const dir = isRtl ? -1 : 1;
  const k = Math.max(0.4, Math.min(2, intensity));

  switch (preset) {
    case 'monolith_rise':
      return {
        from: { opacity: 0, y: 42 * k, scale: 0.98 },
        to: { opacity: 1, y: 0, scale: 1 },
      };
    case 'curtain_split':
      return {
        from: { opacity: 0, clipPath: 'inset(0 50% 0 50%)', scale: 1.04 },
        to: { opacity: 1, clipPath: 'inset(0 0% 0 0%)', scale: 1 },
      };
    case 'spiral_helix_3d':
      return {
        from: { opacity: 0, rotateY: 28 * dir * k, z: -120 * k, y: 24 * k },
        to: { opacity: 1, rotateY: 0, z: 0, y: 0 },
      };
    case 'spotlight_zoom':
      return {
        from: { opacity: 0, scale: 0.88, filter: 'brightness(1.35) blur(8px)' },
        to: { opacity: 1, scale: 1, filter: 'brightness(1) blur(0px)' },
      };
    case 'mosaic_cascade':
      return {
        from: { opacity: 0, y: 28 * k, scale: 0.94 },
        to: { opacity: 1, y: 0, scale: 1 },
      };
    case 'editorial_slide':
      return {
        from: { opacity: 0, x: -48 * dir * k },
        to: { opacity: 1, x: 0 },
      };
    case 'champagne_blur_in':
      return {
        from: { opacity: 0, filter: 'blur(12px)', y: 18 * k },
        to: { opacity: 1, filter: 'blur(0px)', y: 0 },
      };
    case 'perspective_flip':
      return {
        from: { opacity: 0, rotateX: -24 * k, transformPerspective: 900, y: 20 * k },
        to: { opacity: 1, rotateX: 0, y: 0 },
      };
    case 'elastic_bounce':
      return {
        from: { opacity: 0, y: 48 * k, scale: 0.9 },
        to: { opacity: 1, y: 0, scale: 1 },
      };
    case 'hairline_draw':
      return {
        from: { opacity: 0, scaleX: 0.85, transformOrigin: isRtl ? 'right center' : 'left center' },
        to: { opacity: 1, scaleX: 1 },
      };
    case 'stagger_wave':
      return {
        from: { opacity: 0, y: 32 * k, rotateZ: -1.5 * dir * k },
        to: { opacity: 1, y: 0, rotateZ: 0 },
      };
    case 'velvet_fade':
      return {
        from: { opacity: 0, y: 12 * k },
        to: { opacity: 1, y: 0 },
      };
    case 'horizon_glide':
      return {
        from: { opacity: 0, x: 56 * dir * k, scale: 0.97 },
        to: { opacity: 1, x: 0, scale: 1 },
      };
    case 'royal_scale_pop':
      return {
        from: { opacity: 0, scale: 0.82, y: 16 * k },
        to: { opacity: 1, scale: 1, y: 0 },
      };
    case 'kinetic_skew':
      return {
        from: { opacity: 0, skewY: 4 * dir * k, y: 38 * k },
        to: { opacity: 1, skewY: 0, y: 0 },
      };
    case 'gold_shutter_wipe':
      return {
        from: { opacity: 0, clipPath: 'inset(100% 0 0 0)' },
        to: { opacity: 1, clipPath: 'inset(0% 0 0 0)' },
      };
    case 'orbit_depth_lift':
      return {
        from: { opacity: 0, y: 60 * k, scale: 0.9, rotateX: 12 * k },
        to: { opacity: 1, y: 0, scale: 1, rotateX: 0 },
      };
    case 'pillar_stagger':
      return {
        from: { opacity: 0, y: 44 * k, scaleY: 0.94 },
        to: { opacity: 1, y: 0, scaleY: 1 },
      };
    case 'ceremonial_float':
      return {
        from: { opacity: 0, y: 20 * k, scale: 0.98 },
        to: { opacity: 1, y: 0, scale: 1 },
      };
    case 'none':
    default:
      return {
        from: { opacity: 1 },
        to: { opacity: 1 },
      };
  }
}

export function animateElementsWithPreset(
  targets: gsap.TweenTarget,
  preset: AnimationPresetKey,
  options?: {
    durationMs?: number;
    staggerMs?: number;
    delayMs?: number;
    intensity?: number;
    easing?: string;
    isRtl?: boolean;
  }
): gsap.core.Tween | null {
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.set(targets, { opacity: 1, clearProps: 'transform,filter,clipPath' });
    return null;
  }
  if (preset === 'none') {
    gsap.set(targets, { opacity: 1, clearProps: 'transform,filter,clipPath' });
    return null;
  }

  const { from, to } = getPresetTweenVars(preset, options?.intensity ?? 1, options?.isRtl ?? false);
  return gsap.fromTo(targets, from, {
    ...to,
    duration: Math.max(0.18, (options?.durationMs ?? 720) / 1000),
    stagger: Math.max(0, (options?.staggerMs ?? 45) / 1000),
    delay: Math.max(0, (options?.delayMs ?? 0) / 1000),
    ease: options?.easing || 'power3.out',
    overwrite: 'auto',
    clearProps: 'filter,clipPath',
  });
}

export function animateZoneOnScroll(
  container: HTMLElement | null,
  selector: string,
  zone: AnimationZoneConfig | undefined,
  isRtl: boolean
): (() => void) | undefined {
  if (!container || !zone || !zone.enabled || zone.preset_key === 'none') return undefined;
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return undefined;
  }

  const ctx = gsap.context(() => {
    const items = container.querySelectorAll(selector);
    if (!items.length) return;
    const { from, to } = getPresetTweenVars(zone.preset_key, zone.intensity, isRtl);

    gsap.fromTo(items, from, {
      ...to,
      duration: Math.max(0.25, zone.duration_ms / 1000),
      stagger: Math.max(0.01, zone.stagger_ms / 1000),
      delay: Math.max(0, zone.delay_ms / 1000),
      ease: zone.easing || 'power3.out',
      clearProps: 'filter,clipPath',
      scrollTrigger: {
        trigger: container,
        start: 'top 84%',
        once: true,
      },
    });
  }, container);

  return () => ctx.revert();
}

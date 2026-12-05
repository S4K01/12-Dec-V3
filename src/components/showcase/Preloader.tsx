import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Lang, SiteSettings } from '../../types';

interface PreloaderProps {
  settings: SiteSettings;
  lang: Lang;
  onComplete: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ settings, lang, onComplete }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const topCurtainRef = useRef<HTMLDivElement | null>(null);
  const bottomCurtainRef = useRef<HTMLDivElement | null>(null);
  const seamRef = useRef<HTMLDivElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [percent, setPercent] = useState(0);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => onComplete(),
    });
    tl.to(coreRef.current, { opacity: 0, y: -14, duration: 0.3, ease: 'power2.in' }, 0)
      .to(seamRef.current, { opacity: 0.9, scaleX: 1, duration: 0.22, ease: 'power2.out' }, 0.08)
      .to(topCurtainRef.current, { yPercent: -100, duration: 0.78, ease: 'expo.inOut' }, 0.2)
      .to(bottomCurtainRef.current, { yPercent: 100, duration: 0.78, ease: 'expo.inOut' }, 0.2)
      .to(seamRef.current, { opacity: 0, duration: 0.25 }, 0.35);
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPercent(100);
      const t = window.setTimeout(onComplete, 100);
      return () => window.clearTimeout(t);
    }

    const circumference = 2 * Math.PI * 52;
    if (ringRef.current) {
      ringRef.current.style.strokeDasharray = `${circumference}`;
      ringRef.current.style.strokeDashoffset = `${circumference}`;
    }

    const counter = { val: 0 };
    const tween = gsap.to(counter, {
      val: 100,
      duration: 1.0,
      ease: 'power2.inOut',
      onUpdate: () => {
        const v = Math.round(counter.val);
        setPercent(v);
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${v / 100})`;
        }
        if (ringRef.current) {
          ringRef.current.style.strokeDashoffset = `${circumference * (1 - v / 100)}`;
        }
      },
      onComplete: () => {
        window.setTimeout(finish, 120);
      },
    });

    return () => {
      tween.kill();
    };
  }, []);

  const headline = lang === 'ar' ? settings.loader_headline_ar : settings.loader_headline_en;
  const uni = lang === 'ar' ? settings.university_ar : settings.university_en;
  const date = lang === 'ar' ? settings.ceremony_date_ar : settings.ceremony_date_en;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden select-none"
      aria-live="polite"
    >
      <div
        ref={topCurtainRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#05060A]"
      />
      <div
        ref={bottomCurtainRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#05060A]"
      />
      {/* Luminous gold filament along the parting seam */}
      <div
        ref={seamRef}
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-25 origin-center"
        style={{ transform: 'scaleX(0.35)' }}
      />

      <div ref={coreRef} className="relative z-10 flex flex-col items-center text-center px-6 max-w-xl">
        {/* Animated SVG Gold Seal Stroke Draw */}
        <div className="relative w-28 h-28 flex items-center justify-center mb-7">
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="rgba(212, 175, 55, 0.14)"
              strokeWidth="1.2"
            />
            <circle
              ref={ringRef}
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <img
            src={settings.standby_logo_url || '/assets/demo/emblem-12dec.svg'}
            alt={settings.brand_mark}
            className="w-16 h-16 object-contain"
          />
        </div>

        <div className="flex items-baseline gap-1.5 font-display text-6xl sm:text-7xl font-normal tracking-tight text-[#F9F7F2] tabular-nums">
          <span>{String(percent).padStart(2, '0')}</span>
          <span className="text-xl text-[#D4AF37] font-mono-tabular">%</span>
        </div>

        <p className="mt-4 text-sm text-[#B4BDD0] max-w-md leading-relaxed tracking-wide">
          {headline}
        </p>

        <div className="mt-6 w-64 sm:w-80 h-[1px] bg-white/10 overflow-hidden">
          <div
            ref={barRef}
            className="h-full w-full bg-gradient-to-r from-[#967215] via-[#F4DF96] to-[#D4AF37] origin-left"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="mt-5 flex items-center gap-2.5 text-xs text-[#78839B] tracking-wide">
          <span>{uni}</span>
          <span aria-hidden="true">·</span>
          <span>{date}</span>
        </div>

        <button
          type="button"
          onClick={finish}
          className="mt-8 text-xs tracking-wider text-[#9CA6BC] hover:text-[#F4DF96] transition-colors cursor-pointer"
        >
          {lang === 'ar' ? 'تخطي والدخول للمنصة' : 'Enter Auditorium'}
        </button>
      </div>
    </div>
  );
};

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
  const coreRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [percent, setPercent] = useState(0);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => onComplete(),
    });
    tl.to(coreRef.current, { opacity: 0, scale: 0.94, duration: 0.28, ease: 'power2.in' }, 0)
      .to(topCurtainRef.current, { yPercent: -100, duration: 0.68, ease: 'expo.inOut' }, 0.14)
      .to(bottomCurtainRef.current, { yPercent: 100, duration: 0.68, ease: 'expo.inOut' }, 0.14);
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPercent(100);
      const t = window.setTimeout(onComplete, 120);
      return () => window.clearTimeout(t);
    }

    const counter = { val: 0 };
    const tween = gsap.to(counter, {
      val: 100,
      duration: 1.05,
      ease: 'power2.inOut',
      onUpdate: () => {
        const v = Math.round(counter.val);
        setPercent(v);
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${v / 100})`;
        }
      },
      onComplete: () => {
        window.setTimeout(finish, 140);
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
        className="absolute inset-x-0 top-0 h-1/2 bg-[#06070B] border-b border-white/10"
      />
      <div
        ref={bottomCurtainRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#06070B] border-t border-white/10"
      />

      <div ref={coreRef} className="relative z-10 flex flex-col items-center text-center px-6 max-w-xl">
        <div className="w-24 h-24 rounded-full border border-[#D4AF37]/45 flex items-center justify-center mb-6 bg-[#0E1119]">
          <img
            src={settings.standby_logo_url || '/assets/demo/emblem-12dec.svg'}
            alt={settings.brand_mark}
            className="w-16 h-16 object-contain"
          />
        </div>

        <div className="flex items-baseline gap-1 font-display text-6xl sm:text-7xl font-bold tracking-tight text-[#F9F7F2] tabular-nums">
          <span>{String(percent).padStart(2, '0')}</span>
          <span className="text-2xl text-[#D4AF37]">%</span>
        </div>

        <p className="mt-4 text-sm sm:text-base text-[#B4BDD0] max-w-md leading-relaxed">
          {headline}
        </p>

        <div className="mt-6 w-72 sm:w-80 h-[2px] bg-white/10 overflow-hidden">
          <div
            ref={barRef}
            className="h-full w-full bg-[#D4AF37] origin-left"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="mt-5 flex items-center gap-2 text-xs text-[#78839B]">
          <span>{uni}</span>
          <span aria-hidden="true">·</span>
          <span>{date}</span>
        </div>

        <button
          type="button"
          onClick={finish}
          className="mt-7 text-xs text-[#78839B] hover:text-[#F9F7F2] transition-colors underline underline-offset-4 cursor-pointer"
        >
          {lang === 'ar' ? 'دخول مباشر' : 'Enter Stage'}
        </button>
      </div>
    </div>
  );
};

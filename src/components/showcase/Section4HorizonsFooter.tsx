import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';
import type { AnimationZoneConfig, CareerHorizon, Lang, SiteSettings } from '../../types';
import { animateZoneOnScroll } from '../../lib/gsapMotion';

gsap.registerPlugin(ScrollTrigger);

interface Section4HorizonsFooterProps {
  settings: SiteSettings;
  horizons: CareerHorizon[];
  lang: Lang;
  isRtl: boolean;
  horizonsZone?: AnimationZoneConfig;
  onNavigateRoute: (path: string) => void;
}

export const Section4HorizonsFooter: React.FC<Section4HorizonsFooterProps> = ({
  settings,
  horizons,
  lang,
  isRtl,
  horizonsZone,
  onNavigateRoute,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const fillPathRef = useRef<SVGPathElement | null>(null);
  const strokePathRef = useRef<SVGPathElement | null>(null);
  const [selectedHorizon, setSelectedHorizon] = useState<CareerHorizon | null>(null);

  const visibleHorizons = horizons
    .filter((h) => h.is_visible)
    .sort((a, b) => a.display_order - b.display_order);

  useEffect(() => {
    return animateZoneOnScroll(sectionRef.current, '[data-horizon-anim]', horizonsZone, isRtl);
  }, [horizonsZone, isRtl]);

  // Genuine GSAP ScrollTrigger Velocity-Reactive + Pointer-Interactive Elastic Footer Bounce
  useEffect(() => {
    const footerEl = footerRef.current;
    const fillPath = fillPathRef.current;
    const strokePath = strokePathRef.current;
    if (!footerEl || !fillPath || !strokePath) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const curve = { cx: 720, cy: 120 };
    const renderCurve = () => {
      const dStroke = `M 0 120 Q ${curve.cx.toFixed(1)} ${curve.cy.toFixed(1)} 1440 120`;
      const dFill = `${dStroke} L 1440 160 L 0 160 Z`;
      strokePath.setAttribute('d', dStroke);
      fillPath.setAttribute('d', dFill);
    };

    const bounceCurve = (pullY: number, pullX = 720) => {
      gsap.killTweensOf(curve);
      gsap.to(curve, {
        cx: pullX,
        cy: Math.max(12, Math.min(156, pullY)),
        duration: 0.22,
        ease: 'power2.out',
        onUpdate: renderCurve,
        onComplete: () => {
          gsap.to(curve, {
            cx: 720,
            cy: 120,
            duration: 1.35,
            ease: 'elastic.out(1, 0.38)',
            onUpdate: renderCurve,
          });
        },
      });
    };

    const st = ScrollTrigger.create({
      trigger: footerEl,
      start: 'top bottom',
      end: 'bottom bottom',
      onEnter: () => bounceCurve(26, 720),
      onUpdate: (self) => {
        const vel = self.getVelocity();
        if (Math.abs(vel) > 260) {
          const pull = 120 - Math.max(-85, Math.min(85, vel * 0.045));
          bounceCurve(pull, 720);
        }
      },
    });

    const onPointerMove = (e: PointerEvent) => {
      const rect = footerEl.getBoundingClientRect();
      const relX = Math.max(0.15, Math.min(0.85, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / 180));
      gsap.to(curve, {
        cx: relX * 1440,
        cy: 38 + relY * 86,
        duration: 0.25,
        ease: 'power2.out',
        onUpdate: renderCurve,
      });
    };

    const onPointerLeave = () => {
      gsap.to(curve, {
        cx: 720,
        cy: 120,
        duration: 1.35,
        ease: 'elastic.out(1, 0.42)',
        onUpdate: renderCurve,
      });
    };

    footerEl.addEventListener('pointermove', onPointerMove);
    footerEl.addEventListener('pointerleave', onPointerLeave);

    return () => {
      st.kill();
      gsap.killTweensOf(curve);
      footerEl.removeEventListener('pointermove', onPointerMove);
      footerEl.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <>
      {/* SECTION 4: Post-Graduation Career Horizons */}
      <section ref={sectionRef} id="section-horizons" className="py-24">
        <div className="stage-container">
          <div className="mb-12">
            <div className="text-xs font-medium text-[var(--gold-400)] mb-1.5">
              04. {lang === 'ar' ? 'مسارات المستقبل المهني' : 'Post-Graduation Career Pathways'}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              {lang === 'ar' ? settings.sec4_title_ar : settings.sec4_title_en}
            </h2>
            <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
              {lang === 'ar' ? settings.sec4_sub_ar : settings.sec4_sub_en}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {visibleHorizons.map((h, idx) => {
              const title = lang === 'ar' ? h.title_ar : h.title_en;
              const sub = lang === 'ar' ? h.subtitle_ar : h.subtitle_en;
              const desc = lang === 'ar' ? h.description_ar : h.description_en;
              const outlook = lang === 'ar' ? h.market_outlook_ar : h.market_outlook_en;
              const cta = lang === 'ar' ? h.cta_label_ar : h.cta_label_en;
              return (
                <article
                  key={h.id}
                  data-horizon-anim
                  className="surface-panel rounded-2xl p-6 flex flex-col justify-between hover:border-[var(--border-strong)] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <Compass className="w-5 h-5" style={{ color: h.accent_color || 'var(--gold-400)' }} />
                      <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mb-1">
                      {title}
                    </h3>
                    <div className="text-xs font-medium mb-3" style={{ color: h.accent_color }}>
                      {sub}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-4">{desc}</p>
                    <div className="text-xs text-[var(--text-muted)] mb-3">{outlook}</div>
                    <div className="text-xs text-[var(--text-secondary)] font-mono-tabular mb-5">
                      {h.skills.slice(0, 4).join(' · ')}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedHorizon(h)}
                    className="inline-flex items-center justify-between w-full px-4 py-2.5 rounded-lg text-xs font-semibold surface-elevated text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                  >
                    <span>{cta}</span>
                    <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* GSAP Elastic Footer Bounce (Interactive SVG Quadratic Bézier Curve Morphing) */}
      <footer ref={footerRef} className="relative mt-8 select-none">
        <div className="w-full h-36 sm:h-40 overflow-hidden pointer-events-none" aria-hidden="true">
          <svg
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
            className="w-full h-full block"
          >
            <path
              ref={fillPathRef}
              d="M 0 120 Q 720 120 1440 120 L 1440 160 L 0 160 Z"
              fill="var(--bg-footer)"
            />
            <path
              ref={strokePathRef}
              d="M 0 120 Q 720 120 1440 120"
              fill="none"
              stroke="var(--gold-400)"
              strokeWidth="1.8"
              strokeOpacity="0.82"
            />
          </svg>
        </div>

        <div className="bg-[var(--bg-footer)] pb-16 pt-6">
          <div className="stage-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8">
              <div className="text-xs font-mono-tabular text-[var(--gold-400)] mb-2">
                {settings.brand_mark} · {settings.class_year}
              </div>
              <h2
                className="font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-tight mb-4"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'ar' ? settings.footer_title_ar : settings.footer_title_en}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mb-7">
                {lang === 'ar' ? settings.university_ar : settings.university_en} —{' '}
                {lang === 'ar' ? settings.venue_ar : settings.venue_en}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={settings.project3_url || '#project-3-archive'}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-gold-solid transition-all"
                >
                  <span>{lang === 'ar' ? settings.footer_cta_ar : settings.footer_cta_en}</span>
                  <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                </a>
                <button
                  type="button"
                  onClick={() => onNavigateRoute('/stage-controller')}
                  className="px-5 py-3 rounded-lg text-sm font-medium surface-elevated text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {lang === 'ar' ? 'وحدة التحكم المباشر' : 'Live Operator Deck'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateRoute('/admin')}
                  className="px-5 py-3 rounded-lg text-sm font-medium surface-elevated text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {lang === 'ar' ? 'استوديو الإدارة' : 'Admin Studio'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col lg:items-end gap-4 text-xs text-[var(--text-muted)]">
              <div className="flex flex-wrap gap-4">
                <a href="#section-mosaic" className="hover:text-[var(--text-primary)] transition-colors">
                  01 {lang === 'ar' ? 'الفسيفساء' : 'Mosaic'}
                </a>
                <a href="#section-stage" className="hover:text-[var(--text-primary)] transition-colors">
                  02 {lang === 'ar' ? 'المنصة 3D' : 'Stage 3D'}
                </a>
                <a href="#section-faculty" className="hover:text-[var(--text-primary)] transition-colors">
                  03 {lang === 'ar' ? 'الأساتذة' : 'Faculty'}
                </a>
                <a href="#section-horizons" className="hover:text-[var(--text-primary)] transition-colors">
                  04 {lang === 'ar' ? 'الآفاق' : 'Horizons'}
                </a>
              </div>
              <div>
                © {settings.class_year} {settings.brand_mark} — {lang === 'ar' ? settings.college_ar : settings.college_en}
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Actionable Career Roadmap Slide-Over Drawer */}
      {selectedHorizon && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedHorizon(null)}
        >
          <aside
            className="w-full max-w-xl h-full bg-[var(--bg-surface)] border-s border-[var(--border-strong)] p-6 sm:p-8 overflow-y-auto flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
                <div>
                  <div className="text-xs font-medium mb-1" style={{ color: selectedHorizon.accent_color }}>
                    {lang === 'ar' ? selectedHorizon.subtitle_ar : selectedHorizon.subtitle_en}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    {lang === 'ar' ? selectedHorizon.title_ar : selectedHorizon.title_en}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedHorizon(null)}
                  aria-label="Close Drawer"
                  className="p-2 rounded-lg surface-elevated text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-5">
                {lang === 'ar' ? selectedHorizon.description_ar : selectedHorizon.description_en}
              </p>

              <div className="mt-6">
                <div className="text-xs font-semibold text-[var(--gold-400)] mb-3">
                  {lang === 'ar' ? 'خطوات المسار العملية' : 'Actionable Roadmap Steps'}
                </div>
                <ol className="space-y-3">
                  {selectedHorizon.roadmap_steps.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--gold-400)]" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-6">
                <div className="text-xs font-semibold text-[var(--gold-400)] mb-2">
                  {lang === 'ar' ? 'المهارات الأساسية' : 'Core Skills'}
                </div>
                <div className="text-sm text-[var(--text-secondary)] font-mono-tabular">
                  {selectedHorizon.skills.join(' · ')}
                </div>
              </div>

              <div className="mt-6">
                <div className="text-xs font-semibold text-[var(--gold-400)] mb-2">
                  {lang === 'ar' ? 'شهادات مهنية مقترحة' : 'Recommended Certifications'}
                </div>
                <div className="text-sm text-[var(--text-secondary)]">
                  {selectedHorizon.certifications.join(' · ')}
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-[var(--border-hairline)] flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedHorizon(null)}
                className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-gold-solid cursor-pointer"
              >
                {lang === 'ar' ? 'تم الاطلاع' : 'Done'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

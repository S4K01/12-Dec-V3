import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Database, GitBranch, KeyRound, MonitorPlay, SlidersHorizontal, Settings2 } from 'lucide-react';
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

  const visibleHorizons = horizons
    .filter((h) => h.is_visible)
    .sort((a, b) => a.display_order - b.display_order);

  const [selectedId, setSelectedId] = useState<number>(() => visibleHorizons[0]?.id ?? 0);
  const activeHorizon =
    visibleHorizons.find((h) => h.id === selectedId) || visibleHorizons[0] || null;

  useEffect(() => {
    return animateZoneOnScroll(sectionRef.current, '[data-horizon-anim]', horizonsZone, isRtl);
  }, [horizonsZone, isRtl]);

  // GSAP ScrollTrigger Velocity-Reactive + Pointer-Interactive Elastic Footer Bounce
  useEffect(() => {
    const footerEl = footerRef.current;
    const fillPath = fillPathRef.current;
    const strokePath = strokePathRef.current;
    if (!footerEl || !fillPath || !strokePath) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const curve = { cx: 720, cy: 130 };
    const renderCurve = () => {
      const dStroke = `M 0 130 Q ${curve.cx.toFixed(1)} ${curve.cy.toFixed(1)} 1440 130`;
      const dFill = `${dStroke} L 1440 180 L 0 180 Z`;
      strokePath.setAttribute('d', dStroke);
      fillPath.setAttribute('d', dFill);
    };

    const bounceCurve = (pullY: number, pullX = 720) => {
      gsap.killTweensOf(curve);
      gsap.to(curve, {
        cx: pullX,
        cy: Math.max(10, Math.min(172, pullY)),
        duration: 0.22,
        ease: 'power2.out',
        onUpdate: renderCurve,
        onComplete: () => {
          gsap.to(curve, {
            cx: 720,
            cy: 130,
            duration: 1.45,
            ease: 'elastic.out(1, 0.36)',
            onUpdate: renderCurve,
          });
        },
      });
    };

    const st = ScrollTrigger.create({
      trigger: footerEl,
      start: 'top bottom',
      end: 'bottom bottom',
      onEnter: () => bounceCurve(22, 720),
      onUpdate: (self) => {
        const vel = self.getVelocity();
        if (Math.abs(vel) > 240) {
          const pull = 130 - Math.max(-96, Math.min(96, vel * 0.048));
          bounceCurve(pull, 720);
        }
      },
    });

    const onPointerMove = (e: PointerEvent) => {
      const rect = footerEl.getBoundingClientRect();
      const relX = Math.max(0.12, Math.min(0.88, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / 210));
      gsap.to(curve, {
        cx: relX * 1440,
        cy: 34 + relY * 96,
        duration: 0.24,
        ease: 'power2.out',
        onUpdate: renderCurve,
      });
    };

    const onPointerLeave = () => {
      gsap.to(curve, {
        cx: 720,
        cy: 130,
        duration: 1.45,
        ease: 'elastic.out(1, 0.4)',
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

  const branchCount = Math.max(1, visibleHorizons.length);

  return (
    <>
      {/* SECTION 4: Compact ERD / roadmap.sh-Style Career Paths Overview */}
      <section ref={sectionRef} id="section-horizons" className="py-24">
        <div className="stage-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 mb-10 border-b border-[var(--border-hairline)]">
            <div>
              <div className="text-xs font-medium tracking-wider text-[var(--gold-400)] mb-2">
                04. {lang === 'ar' ? 'نظرة سريعة على المسارات' : 'Quick Career Map'}
              </div>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'ar' ? settings.sec4_title_ar : settings.sec4_title_en}
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)] max-w-lg leading-relaxed">
              {lang === 'ar' ? settings.sec4_sub_ar : settings.sec4_sub_en}
            </p>
          </div>

          {/* ERD / roadmap.sh Visual Diagram Canvas */}
          <div
            data-horizon-anim
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/55 p-6 sm:p-8 lg:p-10"
            style={{
              backgroundImage:
                'radial-gradient(color-mix(in srgb, var(--text-muted) 22%, transparent) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          >
            {/* LEVEL 1: Root ERD Entity (GRADUATE) + Connector + LEVEL 2 (CORE_FOUNDATION) */}
            <div className="flex flex-col items-center">
              <div className="w-full max-w-sm rounded-xl border border-[var(--gold-400)]/70 bg-[var(--bg-canvas)] shadow-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-[var(--gold-400)]/15 border-b border-[var(--gold-400)]/35 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-mono-tabular font-bold text-[var(--gold-300)]">
                    <Database className="w-3.5 h-3.5" />
                    <span>GRADUATE ({settings.brand_mark})</span>
                  </div>
                  <span className="text-[10px] font-mono-tabular text-[var(--text-muted)]">
                    {lang === 'ar' ? 'نقطة البداية' : 'ROOT'}
                  </span>
                </div>
                <div className="px-4 py-3 space-y-1.5 text-xs font-mono-tabular">
                  <div className="flex items-center justify-between text-[var(--text-primary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <KeyRound className="w-3 h-3 text-[var(--gold-400)]" />
                      <span>PK student_id</span>
                    </span>
                    <span className="text-[var(--text-muted)]">{lang === 'ar' ? 'دفعة 2026' : 'Class 2026'}</span>
                  </div>
                  <div className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span>FK department_code</span>
                    <span className="text-[var(--text-muted)]">MIS / CS / SE / BI / IS / AI</span>
                  </div>
                </div>
              </div>

              {/* Vertical Cardinality Spine 1 -> 1 */}
              <div className="flex flex-col items-center my-1">
                <div className="w-[2px] h-5 bg-[var(--gold-400)]/60" />
                <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--gold-400)]">
                  1 : 1 · {lang === 'ar' ? 'الأساس المشترك' : 'CORE'}
                </span>
                <div className="w-[2px] h-5 bg-[var(--gold-400)]/60" />
              </div>

              {/* LEVEL 2: Core Skills Hub Node (roadmap.sh junction) */}
              <div className="px-5 py-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--gold-300)]">
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'المهارات الأساسية' : 'Core Foundation'}</span>
                </span>
                <span className="text-[var(--text-muted)]">|</span>
                <span className="font-mono-tabular text-[var(--text-primary)]">Git & GitHub</span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="font-mono-tabular text-[var(--text-primary)]">SQL & Databases</span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="font-mono-tabular text-[var(--text-primary)]">Problem Solving</span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="font-mono-tabular text-[var(--text-primary)]">Portfolio Project</span>
              </div>

              {/* Orthogonal SVG ERD Bus Connector (1 : N into Track Nodes) */}
              <div className="hidden lg:block w-full h-12" aria-hidden="true">
                <svg viewBox="0 0 1000 56" preserveAspectRatio="none" className="w-full h-full">
                  <line x1="500" y1="0" x2="500" y2="24" stroke="var(--gold-400)" strokeOpacity="0.65" strokeWidth="2" />
                  {branchCount > 1 && (
                    <line
                      x1={1000 / (branchCount * 2)}
                      y1="24"
                      x2={1000 - 1000 / (branchCount * 2)}
                      y2="24"
                      stroke="var(--gold-400)"
                      strokeOpacity="0.5"
                      strokeWidth="2"
                    />
                  )}
                  {visibleHorizons.map((h, i) => {
                    const cx = ((i + 0.5) / branchCount) * 1000;
                    const isSelected = activeHorizon?.id === h.id;
                    return (
                      <g key={h.id}>
                        <line
                          x1={cx}
                          y1="24"
                          x2={cx}
                          y2="56"
                          stroke={isSelected ? h.accent_color || 'var(--gold-400)' : 'var(--gold-400)'}
                          strokeOpacity={isSelected ? '1' : '0.45'}
                          strokeWidth={isSelected ? '2.5' : '1.75'}
                        />
                        <circle
                          cx={cx}
                          cy="24"
                          r={isSelected ? '4.5' : '3'}
                          fill={isSelected ? h.accent_color || 'var(--gold-400)' : 'var(--bg-canvas)'}
                          stroke="var(--gold-400)"
                          strokeWidth="1.5"
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="lg:hidden h-5 w-[2px] bg-[var(--gold-400)]/50" />
            </div>

            {/* LEVEL 3: Clickable Track Entity Nodes (ERD Table Style) */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5"
              role="tablist"
              aria-label={lang === 'ar' ? 'مسارات التخصص' : 'Career Tracks'}
            >
              {visibleHorizons.map((h, idx) => {
                const isSelected = activeHorizon?.id === h.id;
                const title = lang === 'ar' ? h.title_ar : h.title_en;
                const sub = lang === 'ar' ? h.subtitle_ar : h.subtitle_en;
                const accent = h.accent_color || '#D4AF37';
                return (
                  <button
                    key={h.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(h.id)}
                    className={`group rounded-xl overflow-hidden text-start border transition-all cursor-pointer bg-[var(--bg-canvas)] ${
                      isSelected
                        ? 'shadow-lg -translate-y-0.5'
                        : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)] opacity-85 hover:opacity-100'
                    }`}
                    style={isSelected ? { borderColor: accent } : undefined}
                  >
                    {/* Entity Header */}
                    <div
                      className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: isSelected ? `${accent}18` : 'transparent',
                      }}
                    >
                      <span className="text-[11px] font-mono-tabular font-bold" style={{ color: accent }}>
                        0{idx + 1} · {h.slug.toUpperCase().slice(0, 8)}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[var(--text-muted)]">1:N</span>
                    </div>

                    {/* Entity Attributes */}
                    <div className="p-3.5">
                      <div className="font-display font-bold text-sm text-[var(--text-primary)] leading-snug">
                        {title}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">{sub}</div>

                      <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] space-y-1">
                        {h.skills.slice(0, 3).map((sk, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-[var(--text-secondary)] truncate"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: accent }}
                            />
                            <span className="truncate">{sk}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact Selected Track Summary Strip (Roadmap.sh mini steps — concise on purpose) */}
            {activeHorizon && (
              <div className="mt-6 pt-6 border-t border-[var(--border-hairline)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5">
                  <div
                    className="text-xs font-mono-tabular font-semibold mb-1"
                    style={{ color: activeHorizon.accent_color || 'var(--gold-400)' }}
                  >
                    {lang === 'ar' ? activeHorizon.subtitle_ar : activeHorizon.subtitle_en}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {lang === 'ar' ? activeHorizon.title_ar : activeHorizon.title_en}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                    {lang === 'ar' ? activeHorizon.description_ar : activeHorizon.description_en}
                  </p>
                </div>

                <div className="lg:col-span-7">
                  <div className="text-[11px] text-[var(--text-muted)] mb-2.5">
                    {lang === 'ar' ? 'خطوات البداية المختصرة (التفاصيل الكاملة في مشروع 3)' : 'Quick Starter Steps (Full Roadmap in Project 3)'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {activeHorizon.roadmap_steps.slice(0, 3).map((step, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-start gap-2.5"
                      >
                        <span
                          className="w-5 h-5 rounded-md text-[11px] font-mono-tabular font-bold flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${activeHorizon.accent_color || '#D4AF37'}22`,
                            color: activeHorizon.accent_color || '#D4AF37',
                          }}
                        >
                          {i + 1}
                        </span>
                        <span className="text-xs text-[var(--text-primary)] leading-snug">{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* GSAP Elastic Footer Bounce (Interactive SVG Quadratic Bézier Curve Morphing) */}
      <footer ref={footerRef} className="relative mt-4 select-none">
        <div className="w-full h-40 sm:h-44 overflow-hidden pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 1440 180" preserveAspectRatio="none" className="w-full h-full block">
            <defs>
              <linearGradient id="goldFilament" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--gold-400)" stopOpacity="0.18" />
                <stop offset="50%" stopColor="var(--gold-300)" stopOpacity="0.95" />
                <stop offset="100%" stopColor="var(--gold-400)" stopOpacity="0.18" />
              </linearGradient>
            </defs>
            <path
              ref={fillPathRef}
              d="M 0 130 Q 720 130 1440 130 L 1440 180 L 0 180 Z"
              fill="var(--bg-footer)"
            />
            <path
              ref={strokePathRef}
              d="M 0 130 Q 720 130 1440 130"
              fill="none"
              stroke="url(#goldFilament)"
              strokeWidth="2"
            />
          </svg>
        </div>

        <div className="bg-[var(--bg-footer)] pb-16 pt-6">
          <div className="stage-container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end pb-12 border-b border-[var(--border-hairline)]">
              <div className="lg:col-span-8">
                <div className="text-xs font-mono-tabular tracking-widest text-[var(--gold-400)] mb-3">
                  {settings.brand_mark} · CLASS OF {settings.class_year}
                </div>
                <h2
                  className="font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-[1.1] mb-4"
                  style={{ textWrap: 'balance' }}
                >
                  {lang === 'ar' ? settings.footer_title_ar : settings.footer_title_en}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] mb-8 max-w-xl">
                  {lang === 'ar' ? settings.university_ar : settings.university_en} —{' '}
                  {lang === 'ar' ? settings.venue_ar : settings.venue_en}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('/stage')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-gold-solid cursor-pointer"
                  >
                    <MonitorPlay className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'شاشة العرض الكاملة' : 'Open Projector Screen'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('/stage-controller')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--gold-400)] transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-[var(--gold-400)]" />
                    <span>{lang === 'ar' ? 'وحدة التحكم المباشر' : 'Live Operator Deck'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('/admin')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--gold-400)] transition-colors cursor-pointer"
                  >
                    <Settings2 className="w-4 h-4 text-[var(--gold-400)]" />
                    <span>{lang === 'ar' ? 'استوديو الإدارة' : 'Admin Studio'}</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-4 flex flex-col lg:items-end gap-4 text-xs text-[var(--text-secondary)]">
                <div className="flex flex-wrap gap-6">
                  <a href="#section-mosaic" className="hover:text-[var(--gold-300)] transition-colors">
                    01. {lang === 'ar' ? 'الدفعة' : 'Class'}
                  </a>
                  <a href="#section-stage" className="hover:text-[var(--gold-300)] transition-colors">
                    02. {lang === 'ar' ? 'المنصة 3D' : 'Stage 3D'}
                  </a>
                  <a href="#section-faculty" className="hover:text-[var(--gold-300)] transition-colors">
                    03. {lang === 'ar' ? 'الأساتذة' : 'Faculty'}
                  </a>
                  <a href="#section-horizons" className="hover:text-[var(--gold-300)] transition-colors">
                    04. {lang === 'ar' ? 'المسارات' : 'Paths'}
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
              <span>
                © {settings.class_year} {settings.brand_mark} — {lang === 'ar' ? settings.college_ar : settings.college_en}
              </span>
              <span>
                {lang === 'ar' ? settings.ceremony_date_ar : settings.ceremony_date_en}
              </span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};

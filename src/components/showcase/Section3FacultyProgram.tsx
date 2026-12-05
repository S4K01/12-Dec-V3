import React, { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type {
  AnimationZoneConfig,
  CeremonyTimelineItem,
  ClassMemory,
  FacultyMember,
  Graduate,
  Lang,
  SiteSettings,
} from '../../types';
import { animateZoneOnScroll } from '../../lib/gsapMotion';

interface Section3FacultyProgramProps {
  settings: SiteSettings;
  valedictorians: Graduate[];
  timeline?: CeremonyTimelineItem[];
  faculty: FacultyMember[];
  memories?: ClassMemory[];
  lang: Lang;
  isRtl: boolean;
  programZone?: AnimationZoneConfig;
  facultyZone?: AnimationZoneConfig;
  memoriesZone?: AnimationZoneConfig;
  onJumpToGraduate: (gradId: number) => void;
}

export const Section3FacultyProgram: React.FC<Section3FacultyProgramProps> = ({
  settings,
  valedictorians,
  faculty,
  lang,
  isRtl,
  programZone,
  facultyZone,
  onJumpToGraduate,
}) => {
  const honorRef = useRef<HTMLDivElement | null>(null);
  const facultyRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const cleanups = [
      animateZoneOnScroll(honorRef.current, '[data-program-anim]', programZone, isRtl),
      animateZoneOnScroll(facultyRef.current, '[data-faculty-anim]', facultyZone, isRtl),
    ];
    return () => cleanups.forEach((fn) => fn?.());
  }, [programZone, facultyZone, isRtl]);

  const visibleFaculty = faculty
    .filter((f) => f.is_visible)
    .sort((a, b) => a.display_order - b.display_order);
  const deanCard = visibleFaculty.find((f) => f.is_dean_highlight) || null;
  const facultyGrid = visibleFaculty.filter((f) => f !== deanCard);

  return (
    <section
      ref={facultyRef}
      id="section-faculty"
      className="py-24 lg:py-28 border-b border-[var(--border-hairline)]"
    >
      <div className="stage-container">
        {/* Optional Compact Valedictorians Honor Strip */}
        {settings.show_honor_strip && valedictorians.length > 0 && (
          <div ref={honorRef} className="pb-20 mb-20 border-b border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <div className="text-xs font-medium tracking-wider text-[var(--gold-400)] mb-2">
                  {lang === 'ar' ? 'أوائل الأقسام' : 'Department Top Graduates'}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                  {lang === 'ar' ? 'لوحة الشرف — دفعة ' + settings.class_year : 'Honor Roll — Class of ' + settings.class_year}
                </h2>
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                {valedictorians.length} {lang === 'ar' ? 'أوائل' : 'Honorees'}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
              {valedictorians.map((v, idx) => {
                const name = lang === 'ar' ? v.full_name_ar : v.full_name_en;
                const honor = lang === 'ar' ? v.gpa_honors_ar : v.gpa_honors_en;
                return (
                  <button
                    key={v.id}
                    type="button"
                    data-program-anim
                    onClick={() => onJumpToGraduate(v.id)}
                    className="group flex items-center gap-4 pt-5 border-t border-[var(--border-strong)]/60 hover:border-[var(--gold-400)] transition-colors text-start cursor-pointer"
                  >
                    <div className="relative w-18 h-22 rounded-lg overflow-hidden shrink-0 border border-[var(--border-hairline)] group-hover:border-[var(--gold-400)] transition-colors bg-[#06070B]">
                      <img
                        src={v.photo_url}
                        alt={name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        style={{ objectPosition: `${v.focal_x}% ${v.focal_y}%` }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[var(--gold-400)] mb-1">
                        <span>
                          0{idx + 1} · {v.department_code} · {v.gpa_value.toFixed(2)}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </div>
                      <div className="font-display font-bold text-lg text-[var(--text-primary)] truncate group-hover:text-[var(--gold-300)] transition-colors">
                        {name}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">{honor}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 3 Header: College Tribute & Faculty Wall */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-12 mb-16 border-b border-[var(--border-hairline)]">
          <div className="lg:col-span-7">
            <div className="text-xs font-medium tracking-wider text-[var(--gold-400)] mb-2">
              03. {lang === 'ar' ? settings.college_ar : settings.college_en}
            </div>
            <h2
              className="font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {lang === 'ar' ? settings.sec3_title_ar : settings.sec3_title_en}
            </h2>
          </div>
          <p className="lg:col-span-5 text-base text-[var(--text-secondary)] leading-relaxed">
            {lang === 'ar' ? settings.sec3_message_ar : settings.sec3_message_en}
          </p>
        </div>

        {/* Dean Feature Spread */}
        {deanCard && (
          <article
            data-faculty-anim
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-20 mb-20 border-b border-[var(--border-hairline)]"
          >
            <div className="lg:col-span-4 relative cinema-frame-corners rounded-2xl overflow-hidden hairline-gold aspect-[4/5] bg-[#06070B]">
              <img
                src={deanCard.photo_url}
                alt={lang === 'ar' ? deanCard.full_name_ar : deanCard.full_name_en}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{ objectPosition: `${deanCard.focal_x}% ${deanCard.focal_y}%` }}
              />
            </div>
            <div className="lg:col-span-8 flex flex-col justify-center">
              <div className="text-xs font-mono-tabular tracking-wider text-[var(--gold-400)] mb-3">
                {lang === 'ar' ? deanCard.academic_title_ar : deanCard.academic_title_en}
                <span className="mx-2 text-[var(--text-muted)]">·</span>
                <span className="text-[var(--text-secondary)]">
                  {lang === 'ar' ? deanCard.role_ar : deanCard.role_en}
                </span>
              </div>
              <h3 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-6">
                {lang === 'ar' ? deanCard.full_name_ar : deanCard.full_name_en}
              </h3>
              <span
                className="font-display text-5xl leading-none text-[var(--gold-400)]/55 select-none mb-2"
                aria-hidden="true"
              >
                “
              </span>
              <blockquote className="font-display text-xl sm:text-2xl text-[var(--text-primary)]/90 leading-[1.6] italic max-w-3xl">
                {lang === 'ar' ? deanCard.message_ar : deanCard.message_en}
              </blockquote>
              <div className="mt-8 pt-6 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                {lang === 'ar' ? deanCard.department_ar : deanCard.department_en} ·{' '}
                {lang === 'ar' ? settings.university_ar : settings.university_en}
              </div>
            </div>
          </article>
        )}

        {/* Faculty Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {facultyGrid.map((member) => {
            const name = lang === 'ar' ? member.full_name_ar : member.full_name_en;
            const title = lang === 'ar' ? member.academic_title_ar : member.academic_title_en;
            const dept = lang === 'ar' ? member.department_ar : member.department_en;
            const msg = lang === 'ar' ? member.message_ar : member.message_en;
            return (
              <article key={member.id} data-faculty-anim className="group flex flex-col">
                <div
                  className={`aspect-[4/3] rounded-xl bg-[#06070B] overflow-hidden border transition-colors mb-5 ${
                    member.is_featured
                      ? 'border-[var(--border-strong)]'
                      : 'border-[var(--border-hairline)] group-hover:border-[var(--border-strong)]'
                  }`}
                >
                  <img
                    src={member.photo_url}
                    alt={name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    style={{ objectPosition: `${member.focal_x}% ${member.focal_y}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--gold-400)] mb-1.5">
                  <span className="font-medium">{title}</span>
                  <span className="text-[var(--text-muted)] truncate">{dept}</span>
                </div>
                <h3 className="font-display font-bold text-xl text-[var(--text-primary)] mb-2.5 group-hover:text-[var(--gold-300)] transition-colors">
                  {name}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-[1.68] pt-3 border-t border-[var(--border-hairline)] mt-auto">
                  {msg}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

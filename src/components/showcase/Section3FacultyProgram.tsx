import React, { useEffect, useRef } from 'react';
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
  timeline: CeremonyTimelineItem[];
  faculty: FacultyMember[];
  memories: ClassMemory[];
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
  timeline,
  faculty,
  memories,
  lang,
  isRtl,
  programZone,
  facultyZone,
  memoriesZone,
  onJumpToGraduate,
}) => {
  const programRef = useRef<HTMLElement | null>(null);
  const facultyRef = useRef<HTMLElement | null>(null);
  const memoriesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cleanups = [
      animateZoneOnScroll(programRef.current, '[data-program-anim]', programZone, isRtl),
      animateZoneOnScroll(facultyRef.current, '[data-faculty-anim]', facultyZone, isRtl),
      animateZoneOnScroll(memoriesRef.current, '[data-memory-anim]', memoriesZone, isRtl),
    ];
    return () => cleanups.forEach((fn) => fn?.());
  }, [programZone, facultyZone, memoriesZone, isRtl]);

  const visibleFaculty = faculty
    .filter((f) => f.is_visible)
    .sort((a, b) => a.display_order - b.display_order);
  const deanCard = visibleFaculty.find((f) => f.is_dean_highlight) || null;
  const facultyGrid = visibleFaculty.filter((f) => f !== deanCard);
  const visibleTimeline = timeline
    .filter((t) => t.is_visible)
    .sort((a, b) => a.display_order - b.display_order);
  const visibleMemories = memories
    .filter((m) => m.is_visible)
    .sort((a, b) => a.display_order - b.display_order);

  return (
    <>
      {/* SECTION 2B: Ceremony Run-of-Show Program & Valedictorians Honor Roll */}
      {settings.show_program_strip && (visibleTimeline.length > 0 || valedictorians.length > 0) && (
        <section
          ref={programRef}
          id="section-program"
          className="py-24 border-b border-[var(--border-hairline)]"
        >
          <div className="stage-container">
            <div className="mb-10">
              <div className="text-xs font-medium text-[var(--gold-400)] mb-1.5">
                02B. {lang === 'ar' ? 'البرنامج الرسمي ولوحة الشرف' : 'Official Run-of-Show & Honor Roll'}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
                {lang === 'ar' ? settings.program_title_ar : settings.program_title_en}
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
                {lang === 'ar' ? settings.program_sub_ar : settings.program_sub_en}
              </p>
            </div>

            {settings.show_honor_strip && valedictorians.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
                {valedictorians.map((v) => {
                  const name = lang === 'ar' ? v.full_name_ar : v.full_name_en;
                  const honor = lang === 'ar' ? v.gpa_honors_ar : v.gpa_honors_en;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      data-program-anim
                      onClick={() => onJumpToGraduate(v.id)}
                      className="flex items-center gap-4 p-4 rounded-xl surface-panel hover:border-[var(--border-strong)] transition-all text-start cursor-pointer"
                    >
                      <img
                        src={v.photo_url}
                        alt={name}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 border border-[var(--border-strong)]"
                        style={{ objectPosition: `${v.focal_x}% ${v.focal_y}%` }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-mono-tabular text-[var(--gold-400)]">
                          {v.department_code} · {lang === 'ar' ? 'أوائل الأقسام' : 'Valedictorian'}
                        </div>
                        <div className="font-display font-bold text-base text-[var(--text-primary)] truncate mt-0.5">
                          {name}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">{honor}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {visibleTimeline.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {visibleTimeline.map((step) => (
                  <article
                    key={step.id}
                    data-program-anim
                    className={`p-5 rounded-xl surface-panel ${
                      step.status === 'active' ? 'border-[var(--border-strong)]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono-tabular mb-2">
                      <span className="text-[var(--gold-300)] font-semibold">{step.time_slot}</span>
                      <span className="text-[var(--text-muted)]">
                        {step.status === 'active'
                          ? lang === 'ar' ? 'جارٍ الآن' : 'Active'
                          : step.status === 'completed'
                          ? lang === 'ar' ? 'مكتمل' : 'Completed'
                          : lang === 'ar' ? 'قادم' : 'Upcoming'}{' '}
                        · {step.duration_mins}m
                      </span>
                    </div>
                    <h3 className="font-semibold text-base text-[var(--text-primary)] mb-1">
                      {lang === 'ar' ? step.title_ar : step.title_en}
                    </h3>
                    <div className="text-xs font-medium text-[var(--gold-400)] mb-2">
                      {lang === 'ar' ? step.speaker_ar : step.speaker_en}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {lang === 'ar' ? step.description_ar : step.description_en}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 3: College Tribute, Dean Spotlight, Faculty Wall & Class Memories */}
      <section
        ref={facultyRef}
        id="section-faculty"
        className="py-24 border-b border-[var(--border-hairline)]"
      >
        <div className="stage-container">
          <div className="mb-12">
            <div className="text-xs font-medium text-[var(--gold-400)] mb-1.5">
              03. {lang === 'ar' ? settings.college_ar : settings.college_en}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              {lang === 'ar' ? settings.sec3_title_ar : settings.sec3_title_en}
            </h2>
            <p className="text-base text-[var(--text-secondary)] mt-3 max-w-3xl leading-relaxed">
              {lang === 'ar' ? settings.sec3_message_ar : settings.sec3_message_en}
            </p>
          </div>

          {/* Dean Editorial Spotlight */}
          {deanCard && (
            <article
              data-faculty-anim
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch surface-panel hairline-gold rounded-2xl overflow-hidden mb-12"
            >
              <div className="lg:col-span-4 min-h-[320px] bg-[var(--bg-input)]">
                <img
                  src={deanCard.photo_url}
                  alt={lang === 'ar' ? deanCard.full_name_ar : deanCard.full_name_en}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `${deanCard.focal_x}% ${deanCard.focal_y}%` }}
                />
              </div>
              <div className="lg:col-span-8 p-7 sm:p-10 flex flex-col justify-center">
                <div className="text-xs font-medium text-[var(--gold-400)] mb-2">
                  {lang === 'ar' ? deanCard.academic_title_ar : deanCard.academic_title_en}
                  <span className="mx-2 text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-secondary)]">
                    {lang === 'ar' ? deanCard.role_ar : deanCard.role_en}
                  </span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mb-4">
                  {lang === 'ar' ? deanCard.full_name_ar : deanCard.full_name_en}
                </h3>
                <blockquote className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed italic">
                  “{lang === 'ar' ? deanCard.message_ar : deanCard.message_en}”
                </blockquote>
              </div>
            </article>
          )}

          {/* Doctors, Professors & TAs Appreciation Wall (3-column rhythm) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {facultyGrid.map((member) => {
              const name = lang === 'ar' ? member.full_name_ar : member.full_name_en;
              const title = lang === 'ar' ? member.academic_title_ar : member.academic_title_en;
              const dept = lang === 'ar' ? member.department_ar : member.department_en;
              const msg = lang === 'ar' ? member.message_ar : member.message_en;
              return (
                <article
                  key={member.id}
                  data-faculty-anim
                  className={`surface-panel rounded-2xl overflow-hidden flex flex-col ${
                    member.is_featured ? 'border-[var(--border-strong)]' : ''
                  }`}
                >
                  <div className="aspect-[4/3] bg-[var(--bg-input)] overflow-hidden">
                    <img
                      src={member.photo_url}
                      alt={name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                      style={{ objectPosition: `${member.focal_x}% ${member.focal_y}%` }}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs font-medium text-[var(--gold-400)] mb-1">{title}</div>
                    <h3 className="font-display font-bold text-lg text-[var(--text-primary)] mb-1">{name}</h3>
                    <div className="text-xs text-[var(--text-muted)] mb-3">{dept}</div>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-auto">{msg}</p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Class Journey Memories Reel */}
          {settings.show_memories_wall && visibleMemories.length > 0 && (
            <div ref={memoriesRef} className="mt-20 pt-16 border-t border-[var(--border-hairline)]">
              <div className="mb-8">
                <div className="text-xs font-medium text-[var(--gold-400)] mb-1">
                  {lang === 'ar' ? 'رحلة الأربع سنوات' : 'Four-Year Cohort Journey'}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                  {lang === 'ar' ? 'ذكريات ومحطات دفعة 12/DEC' : 'Milestones & Class Memories'}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleMemories.map((mem) => (
                  <article
                    key={mem.id}
                    data-memory-anim
                    className="surface-panel rounded-2xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] bg-[var(--bg-input)] relative overflow-hidden">
                      <img
                        src={mem.photo_url}
                        alt={lang === 'ar' ? mem.title_ar : mem.title_en}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      <div
                        className="absolute bottom-3 start-4 text-xs font-mono-tabular font-semibold"
                        style={{ color: mem.accent_color || 'var(--gold-300)' }}
                      >
                        {mem.year_label} · {lang === 'ar' ? mem.badge_ar : mem.badge_en}
                      </div>
                    </div>
                    <div className="p-5">
                      <h4 className="font-semibold text-base text-[var(--text-primary)] mb-1.5">
                        {lang === 'ar' ? mem.title_ar : mem.title_en}
                      </h4>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {lang === 'ar' ? mem.story_ar : mem.story_en}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

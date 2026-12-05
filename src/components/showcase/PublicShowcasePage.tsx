import React, { useMemo, useState } from 'react';
import { usePortal } from '../../context/PortalContext';
import { Preloader } from './Preloader';
import { Section1Mosaic } from './Section1Mosaic';
import { Section2Showcase } from './Section2Showcase';
import { Section3FacultyProgram } from './Section3FacultyProgram';
import { Section4HorizonsFooter } from './Section4HorizonsFooter';

interface PublicShowcasePageProps {
  onNavigateRoute: (path: string) => void;
}

export const PublicShowcasePage: React.FC<PublicShowcasePageProps> = ({ onNavigateRoute }) => {
  const { state, lang, isRtl, setLang, setPalette } = usePortal();
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeStageIndex, setActiveStageIndex] = useState(0);

  const visibleGraduates = useMemo(
    () =>
      state.graduates
        .filter((g) => g.is_visible)
        .sort((a, b) => a.display_order - b.display_order),
    [state.graduates]
  );

  const valedictorians = useMemo(
    () => visibleGraduates.filter((g) => g.is_valedictorian),
    [visibleGraduates]
  );

  const zoneMap = useMemo(() => {
    return new Map(state.animations.map((a) => [a.section_key, a]));
  }, [state.animations]);

  const handleJumpToGraduate = (gradId: number) => {
    const idx = visibleGraduates.findIndex((g) => g.id === gradId);
    if (idx >= 0) setActiveStageIndex(idx);
    const el = document.getElementById('section-stage');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {!preloaderDone && (
        <Preloader
          settings={state.settings}
          lang={lang}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* Strict 3-Zone Architectural Top Bar Contract */}
      <header className="w-full border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
        <div className="stage-container flex items-center justify-between gap-8 py-4">
          <a
            href="#section-mosaic"
            className="font-display text-xl font-bold tracking-wider text-[var(--gold-400)] whitespace-nowrap shrink-0"
          >
            {state.settings.brand_mark}
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--text-secondary)]">
            <a
              href="#section-mosaic"
              className="py-1 border-b border-transparent hover:border-[var(--gold-400)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'الدفعة' : 'Class'}
            </a>
            <a
              href="#section-stage"
              className="py-1 border-b border-transparent hover:border-[var(--gold-400)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'المنصة 3D' : 'Stage 3D'}
            </a>
            <a
              href="#section-faculty"
              className="py-1 border-b border-transparent hover:border-[var(--gold-400)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'الأساتذة' : 'Faculty'}
            </a>
            <a
              href="#section-horizons"
              className="py-1 border-b border-transparent hover:border-[var(--gold-400)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'المسارات' : 'Paths'}
            </a>
            <button
              type="button"
              onClick={() => onNavigateRoute('/stage-controller')}
              className="py-1 border-b border-transparent hover:border-[var(--gold-400)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'ar' ? 'التحكم المباشر' : 'Live Deck'}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigateRoute('/admin')}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-gold-solid whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'ar' ? 'استوديو الإدارة' : 'Admin Studio'}
            </button>
          </div>
        </div>
      </header>

      <main>
        <Section1Mosaic
          settings={state.settings}
          departments={state.departments}
          graduates={state.graduates}
          facultyCount={state.faculty.filter((f) => f.is_visible).length}
          lang={lang}
          isRtl={isRtl}
          heroZone={zoneMap.get('sec1_header')}
          mosaicZone={zoneMap.get('sec1_mosaic')}
          onSelectLang={setLang}
          onSelectPalette={setPalette}
          onJumpToStageGraduate={handleJumpToGraduate}
          onNavigateRoute={onNavigateRoute}
        />

        <Section2Showcase
          settings={state.settings}
          departments={state.departments}
          graduates={state.graduates}
          blocks={state.section2Blocks}
          customFields={state.section2Fields}
          lang={lang}
          isRtl={isRtl}
          activeIndex={activeStageIndex}
          onSelectIndex={setActiveStageIndex}
        />

        <Section3FacultyProgram
          settings={state.settings}
          valedictorians={valedictorians}
          timeline={state.timeline}
          faculty={state.faculty}
          memories={state.memories}
          lang={lang}
          isRtl={isRtl}
          programZone={zoneMap.get('program_strip')}
          facultyZone={zoneMap.get('sec3_faculty')}
          memoriesZone={zoneMap.get('memories_strip')}
          onJumpToGraduate={handleJumpToGraduate}
        />

        <Section4HorizonsFooter
          settings={state.settings}
          horizons={state.horizons}
          lang={lang}
          isRtl={isRtl}
          horizonsZone={zoneMap.get('sec4_horizons')}
          onNavigateRoute={onNavigateRoute}
        />
      </main>
    </div>
  );
};

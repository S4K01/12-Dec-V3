import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Compass,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Monitor,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { SCREEN_PROFILES, THEME_PALETTES } from '../../data/seedData';
import type { FacultyMember, Graduate, PaletteKey, PortalState } from '../../types';
import { computeBalancedMosaic } from '../../lib/mosaicMath';
import { PhotoCropModal } from './PhotoCropModal';
import { AdminSection2BuilderTab } from './AdminSection2BuilderTab';
import { AdminMotionStudioTab } from './AdminMotionStudioTab';

interface AdminDashboardPageProps {
  onNavigateRoute: (path: string) => void;
}

type AdminTab =
  | 'overview'
  | 'site_identity'
  | 'graduates'
  | 'section2_builder'
  | 'departments'
  | 'faculty'
  | 'horizons'
  | 'program_scenes'
  | 'animations'
  | 'media_snapshots';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigateRoute }) => {
  const { state, lang, isRtl, setLang, setPalette, updatePortalState, resetPortalState, restoreSnapshot } =
    usePortal();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string>('');
  const [simProfileKey, setSimProfileKey] = useState('fhd_1080p');
  const [simCount, setSimCount] = useState(state.graduates.length);
  const [gradSearch, setGradSearch] = useState('');
  const [editingGrad, setEditingGrad] = useState<Graduate | null>(null);
  const [editingFaculty, setEditingFaculty] = useState<FacultyMember | null>(null);
  const [cropTarget, setCropTarget] = useState<
    { kind: 'graduate'; id: number; url: string; fx: number; fy: number } |
    { kind: 'faculty'; id: number; url: string; fx: number; fy: number } |
    null
  >(null);
  const [purgeConfirm, setPurgeConfirm] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const sortedGrads = useMemo(
    () => [...state.graduates].sort((a, b) => a.display_order - b.display_order),
    [state.graduates]
  );

  const filteredGrads = useMemo(() => {
    const q = gradSearch.trim().toLowerCase();
    if (!q) return sortedGrads;
    return sortedGrads.filter(
      (g) =>
        g.full_name_ar.toLowerCase().includes(q) ||
        g.full_name_en.toLowerCase().includes(q) ||
        g.stage_number.includes(q) ||
        g.department_code.toLowerCase().includes(q)
    );
  }, [sortedGrads, gradSearch]);

  const sortedFaculty = useMemo(
    () => [...state.faculty].sort((a, b) => a.display_order - b.display_order),
    [state.faculty]
  );

  const simProfile = SCREEN_PROFILES.find((p) => p.key === simProfileKey) || SCREEN_PROFILES[1];
  const simResult = useMemo(
    () =>
      computeBalancedMosaic({
        totalCount: simCount,
        viewportWidth: simProfile.w,
        targetHeight: simProfile.h,
        minTileWidth: state.settings.mosaic_min_tile_w,
        minTileHeight: state.settings.mosaic_min_tile_h,
        gutter: state.settings.mosaic_gutter,
        aspectRatio: state.settings.mosaic_aspect_ratio,
        batchSize: state.settings.mosaic_batch_size,
      }),
    [simCount, simProfile, state.settings]
  );

  const moveGraduate = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= sortedGrads.length) return;
    const copy = [...sortedGrads];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((g, i) => ({
      ...g,
      display_order: i + 1,
      stage_number: String(i + 1).padStart(3, '0'),
    }));
    updatePortalState((prev) => ({ ...prev, graduates: reordered }));
    showToast(lang === 'ar' ? 'تم تحديث ترتيب صعود المنصة' : 'Custom stage order saved');
  };

  const saveGraduateDrawer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGrad) return;
    const exists = state.graduates.some((g) => g.id === editingGrad.id);
    updatePortalState((prev) => ({
      ...prev,
      graduates: exists
        ? prev.graduates.map((g) => (g.id === editingGrad.id ? editingGrad : g))
        : [...prev.graduates, editingGrad],
    }));
    setEditingGrad(null);
    showToast(lang === 'ar' ? 'تم حفظ بيانات الخريج' : 'Graduate saved');
  };

  const openNewGraduate = () => {
    const nextId = Math.max(0, ...state.graduates.map((g) => g.id)) + 1;
    const nextOrder = state.graduates.length + 1;
    setEditingGrad({
      id: nextId,
      display_order: nextOrder,
      stage_number: String(nextOrder).padStart(3, '0'),
      full_name_ar: '',
      full_name_en: '',
      nickname_ar: 'خريج 12/DEC',
      nickname_en: 'Class 12/DEC',
      department_code: state.departments[0]?.code || 'MIS',
      specialization_ar: '',
      specialization_en: '',
      gpa_value: 3.8,
      gpa_honors_ar: 'امتياز مع مرتبة الشرف',
      gpa_honors_en: 'High Honors',
      project_title_ar: '',
      project_title_en: '',
      project_summary_ar: '',
      project_summary_en: '',
      tech_stack: ['TypeScript', 'React', 'SQL'],
      quote_ar: '',
      quote_en: '',
      dedication_ar: '',
      dedication_en: '',
      achievements: [],
      custom_fields: {},
      photo_url: '/assets/demo/grad_01.svg',
      focal_x: 50,
      focal_y: 30,
      gallery_photos: ['/assets/demo/grad_01.svg'],
      is_valedictorian: false,
      is_featured: false,
      is_visible: true,
      is_demo: false,
    });
  };

  const exportRosterCsv = () => {
    const header = ['display_order', 'stage_number', 'full_name_ar', 'full_name_en', 'department_code', 'gpa_value', 'project_title_en'];
    const rows = sortedGrads.map((g) =>
      [g.display_order, g.stage_number, g.full_name_ar, g.full_name_en, g.department_code, g.gpa_value, g.project_title_en]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '12dec-graduates-roster.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportFullSnapshot = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `12dec-stage-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(lang === 'ar' ? 'تم تصدير النسخة الاحتياطية الكاملة' : 'Full-site JSON snapshot downloaded');
  };

  const handleImportSnapshotFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortalState;
        const ok = await restoreSnapshot(parsed);
        showToast(ok ? (lang === 'ar' ? 'تمت استعادة النسخة الاحتياطية بنجاح' : 'Snapshot restored successfully') : 'Invalid snapshot');
      } catch {
        showToast('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleUploadMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const item = {
          id: `media_${Date.now()}`,
          name: file.name,
          url: reader.result,
          uploaded_at: new Date().toISOString().slice(0, 10),
          size_kb: Math.max(1, Math.round(file.size / 1024)),
        };
        updatePortalState((prev) => ({
          ...prev,
          mediaLibrary: [item, ...prev.mediaLibrary],
        }));
        showToast(lang === 'ar' ? 'تم رفع الصورة للمكتبة المحلية' : 'Image uploaded to local media library');
      }
    };
    reader.readAsDataURL(file);
  };

  const navItems: Array<{ key: AdminTab; ar: string; en: string; icon: React.ReactNode; badge?: number }> = [
    { key: 'overview', ar: 'نظرة عامة', en: 'Overview', icon: <LayoutGrid className="w-4 h-4" /> },
    { key: 'site_identity', ar: 'الهوية والنصوص والألوان', en: 'Site Identity & Themes', icon: <Sliders className="w-4 h-4" /> },
    { key: 'graduates', ar: 'الخريجون والترتيب', en: 'Graduates & Order', icon: <Users className="w-4 h-4" />, badge: state.graduates.length },
    { key: 'section2_builder', ar: 'باني القسم الثاني', en: 'Section 2 Builder', icon: <Layers className="w-4 h-4" />, badge: state.section2Blocks.filter((b) => b.is_visible).length },
    { key: 'departments', ar: 'الأقسام العلمية', en: 'Departments', icon: <BookOpen className="w-4 h-4" />, badge: state.departments.length },
    { key: 'faculty', ar: 'الأساتذة والدكاترة', en: 'Faculty & Doctors', icon: <Award className="w-4 h-4" />, badge: state.faculty.length },
    { key: 'horizons', ar: 'آفاق ما بعد التخرج', en: 'Career Horizons', icon: <Compass className="w-4 h-4" />, badge: state.horizons.length },
    { key: 'program_scenes', ar: 'البرنامج والمشاهد', en: 'Program & Scenes', icon: <Monitor className="w-4 h-4" />, badge: state.scenes.length },
    { key: 'animations', ar: 'استوديو حركة GSAP', en: 'GSAP Motion Studio', icon: <Sparkles className="w-4 h-4" /> },
    { key: 'media_snapshots', ar: 'الوسائط والنسخ الاحتياطي', en: 'Media & Snapshots', icon: <ImageIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col lg:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full lg:w-68 shrink-0 bg-[var(--bg-surface)] border-b lg:border-b-0 lg:border-e border-[var(--border-hairline)] flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between px-2 pb-4 mb-4 border-b border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => onNavigateRoute('/')}
              className="font-display text-xl font-bold text-[var(--gold-400)] cursor-pointer"
            >
              {state.settings.brand_mark}
            </button>
            <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">CMS Studio</span>
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-1 gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === item.key
                    ? 'bg-gold-solid font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  <span className="truncate">{lang === 'ar' ? item.ar : item.en}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span className="text-[11px] font-mono-tabular opacity-80">{item.badge}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 pt-4 mt-4 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => onNavigateRoute('/stage-controller')}
            className="w-full py-2.5 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
          >
            {lang === 'ar' ? 'فتح وحدة التحكم المباشر' : 'Launch Operator Deck'}
          </button>
          <a
            href="/stage"
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 rounded-lg text-xs font-medium surface-elevated text-center hover:border-[var(--border-strong)]"
          >
            {lang === 'ar' ? 'فتح شاشة البروجكتور' : 'Launch Projector /stage'}
          </a>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[var(--gold-400)]">
              {lang === 'ar' ? 'استوديو الإدارة المحلي المباشر (بدون تسجيل دخول)' : 'Direct Localhost Executive CMS (Zero Auth)'}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
              {lang === 'ar'
                ? navItems.find((n) => n.key === activeTab)?.ar
                : navItems.find((n) => n.key === activeTab)?.en}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateRoute('/')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
            >
              <span>{lang === 'ar' ? 'معاينة المنصة العامة' : 'View Public Showcase'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="px-3 py-2 rounded-lg text-xs border border-[var(--border-subtle)] cursor-pointer"
            >
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
          </div>
        </header>

        {toast && (
          <div className="mx-6 mt-4 px-4 py-2.5 rounded-lg bg-[var(--gold-400)]/15 border border-[var(--gold-400)] text-xs font-medium text-[var(--gold-300)]">
            {toast}
          </div>
        )}

        <main className="flex-1 p-6 overflow-y-auto space-y-6">
          {/* TAB 1: OVERVIEW & MOSAIC SIMULATOR */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="surface-panel rounded-xl p-5">
                  <div className="text-xs text-[var(--text-muted)]">{lang === 'ar' ? 'إجمالي الخريجين' : 'Total Graduates'}</div>
                  <div className="font-display text-3xl font-bold mt-1 tabular-nums">{state.graduates.length}</div>
                </div>
                <div className="surface-panel rounded-xl p-5">
                  <div className="text-xs text-[var(--text-muted)]">{lang === 'ar' ? 'هيئة التدريس' : 'Faculty Members'}</div>
                  <div className="font-display text-3xl font-bold mt-1 tabular-nums">{state.faculty.length}</div>
                </div>
                <div className="surface-panel rounded-xl p-5">
                  <div className="text-xs text-[var(--text-muted)]">{lang === 'ar' ? 'قالب القسم الثاني' : 'Section 2 Layout'}</div>
                  <div className="font-mono-tabular text-lg font-bold text-[var(--gold-400)] mt-2">{state.settings.sec2_layout}</div>
                </div>
                <div className="surface-panel rounded-xl p-5">
                  <div className="text-xs text-[var(--text-muted)]">{lang === 'ar' ? 'مانع الهواتف' : 'Mobile Blocker'}</div>
                  <div className="text-lg font-bold mt-2">
                    {state.settings.mobile_blocker_enabled
                      ? lang === 'ar' ? 'مفعّل (ليلة الحفل)' : 'ON (Ceremony Mode)'
                      : lang === 'ar' ? 'متوقف (مفتوح للجميع)' : 'OFF (All Devices)'}
                  </div>
                </div>
              </div>

              {/* Mathematical Mosaic Screen Simulator */}
              <div className="surface-panel rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      {lang === 'ar' ? 'محاكي هندسة الفسيفساء لشاشات القاعة (1080p / 4K / Ultrawide)' : 'Auditorium Display Mosaic Math Simulator'}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {lang === 'ar'
                        ? 'اختبر كيف يحسب المحرك الأعمدة والصفوف وموازنة الصف الأخير تلقائياً'
                        : 'Verify columns, tile size, orphan balancing, and See More threshold across auditorium screens'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={simProfileKey}
                      onChange={(e) => setSimProfileKey(e.target.value)}
                      className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    >
                      {SCREEN_PROFILES.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={simCount}
                      onChange={(e) => setSimCount(Math.max(1, Number(e.target.value)))}
                      className="w-24 px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">Columns × Rows</div>
                    <div className="font-mono-tabular text-lg font-bold text-[var(--gold-400)]">
                      {simResult.columns} × {simResult.rows}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">Tile Size</div>
                    <div className="font-mono-tabular text-lg font-bold">
                      {simResult.tileWidth}×{simResult.tileHeight}px
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">Initial Visible</div>
                    <div className="font-mono-tabular text-lg font-bold">{simResult.visibleCount}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">See More Queue</div>
                    <div className="font-mono-tabular text-lg font-bold">+{simResult.remainingCount}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">Row Distribution</div>
                    <div className="font-mono-tabular text-xs font-bold mt-1">
                      [{simResult.rowDistribution.join(', ')}]
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SITE IDENTITY, THEMES & MOBILE BLOCKER */}
          {activeTab === 'site_identity' && (
            <div className="space-y-6">
              <div className="surface-panel rounded-2xl p-6 space-y-5">
                <h3 className="font-display text-lg font-bold">
                  {lang === 'ar' ? 'لوحات الألوان الملكية (8 ثيمات حية)' : '8 Live Royal Stage Palettes'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {THEME_PALETTES.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        setPalette(p.key as PaletteKey);
                        showToast(lang === 'ar' ? `تم تفعيل لوحة ${p.name_ar}` : `Activated ${p.name_en}`);
                      }}
                      className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                        state.settings.active_palette === p.key
                          ? 'border-[var(--gold-400)] bg-[var(--gold-400)]/10'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: p.canvas }} />
                        <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: p.surface }} />
                        <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: p.accent }} />
                      </div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {lang === 'ar' ? p.name_ar : p.name_en}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="surface-panel rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-lg font-bold">
                  {lang === 'ar' ? 'الهوية والعناوين وإعدادات الفسيفساء ومانع الهواتف' : 'Bilingual Identity, Mosaic Thresholds & Mobile Blocker'}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(
                    [
                      ['brand_mark', 'Event Mark'],
                      ['class_year', 'Class Year'],
                      ['university_ar', 'University (AR)'],
                      ['university_en', 'University (EN)'],
                      ['college_ar', 'College (AR)'],
                      ['college_en', 'College (EN)'],
                      ['ceremony_title_ar', 'Ceremony Title (AR)'],
                      ['ceremony_title_en', 'Ceremony Title (EN)'],
                      ['ceremony_date_ar', 'Date (AR)'],
                      ['ceremony_date_en', 'Date (EN)'],
                      ['venue_ar', 'Venue (AR)'],
                      ['venue_en', 'Venue (EN)'],
                      ['footer_title_ar', 'Elastic Footer Title (AR)'],
                      ['footer_title_en', 'Elastic Footer Title (EN)'],
                      ['project3_url', 'Project 3 Archive URL'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-xs text-[var(--text-muted)] mb-1">{label}</label>
                      <input
                        type="text"
                        value={String(state.settings[field])}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            settings: { ...prev.settings, [field]: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                    </div>
                  ))}
                </div>

                {/* Mosaic Threshold Controls */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[var(--border-hairline)]">
                  <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1">Min Tile Width (px)</label>
                    <input
                      type="number"
                      min={140}
                      max={340}
                      value={state.settings.mosaic_min_tile_w}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, mosaic_min_tile_w: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1">Min Tile Height (px)</label>
                    <input
                      type="number"
                      min={160}
                      max={400}
                      value={state.settings.mosaic_min_tile_h}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, mosaic_min_tile_h: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1">Gutter (px)</label>
                    <input
                      type="number"
                      min={8}
                      max={36}
                      value={state.settings.mosaic_gutter}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, mosaic_gutter: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1">See More Batch Size</label>
                    <input
                      type="number"
                      min={4}
                      max={48}
                      value={state.settings.mosaic_batch_size}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, mosaic_batch_size: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                    />
                  </div>
                </div>

                {/* One-Click Mobile Blocker & Section Visibility Toggles */}
                <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-[var(--border-hairline)]">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.settings.mobile_blocker_enabled}
                      onChange={(e) => {
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, mobile_blocker_enabled: e.target.checked },
                        }));
                        showToast(
                          e.target.checked
                            ? 'Mobile Blocker enabled (<1024px)'
                            : 'Mobile Blocker disabled for all devices'
                        );
                      }}
                      className="accent-[var(--gold-400)]"
                    />
                    <span>{lang === 'ar' ? 'تفعيل مانع الهواتف والشاشات الصغيرة (<1024px)' : 'Enable Phone / Small-Screen Blocker (<1024px)'}</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.settings.show_program_strip}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, show_program_strip: e.target.checked },
                        }))
                      }
                      className="accent-[var(--gold-400)]"
                    />
                    <span>{lang === 'ar' ? 'إظهار شريط البرنامج والأوائل' : 'Show Ceremony Program & Honors'}</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.settings.show_memories_wall}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, show_memories_wall: e.target.checked },
                        }))
                      }
                      className="accent-[var(--gold-400)]"
                    />
                    <span>{lang === 'ar' ? 'إظهار شريط ذكريات الدفعة' : 'Show Class Memories Reel'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => onNavigateRoute('/mobile-blocked')}
                    className="text-xs underline text-[var(--gold-400)] cursor-pointer"
                  >
                    {lang === 'ar' ? 'معاينة شاشة مانع الهواتف' : 'Preview Mobile Blocker'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GRADUATES & CUSTOM ORDER */}
          {activeTab === 'graduates' && (
            <div className="surface-panel rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={gradSearch}
                  onChange={(e) => setGradSearch(e.target.value)}
                  placeholder={lang === 'ar' ? 'بحث في الخريجين...' : 'Filter graduates by name, dept, or stage #...'}
                  className="px-3.5 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] w-64"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportRosterCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs surface-elevated cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openNewGraduate}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إضافة خريج' : 'Add Graduate'}</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-[var(--border-hairline)] text-[var(--text-muted)] text-start">
                    <tr>
                      <th className="py-2.5 px-2 text-start">Order</th>
                      <th className="py-2.5 px-2 text-start">Portrait</th>
                      <th className="py-2.5 px-2 text-start">Graduate</th>
                      <th className="py-2.5 px-2 text-start">Dept</th>
                      <th className="py-2.5 px-2 text-start">GPA</th>
                      <th className="py-2.5 px-2 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {filteredGrads.map((g) => {
                      const masterIdx = sortedGrads.findIndex((x) => x.id === g.id);
                      return (
                        <tr key={g.id} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 px-2 font-mono-tabular whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveGraduate(masterIdx, -1)}
                                disabled={masterIdx === 0}
                                className="p-1 rounded bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveGraduate(masterIdx, 1)}
                                disabled={masterIdx === sortedGrads.length - 1}
                                className="p-1 rounded bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <span className="ms-1 text-[var(--gold-400)]">#{g.stage_number}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2">
                            <img
                              src={g.photo_url}
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover border border-white/10"
                              style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }}
                            />
                          </td>
                          <td className="py-2.5 px-2">
                            <div className="font-semibold text-[var(--text-primary)]">{g.full_name_ar}</div>
                            <div className="text-[11px] text-[var(--text-muted)]">{g.full_name_en}</div>
                          </td>
                          <td className="py-2.5 px-2 font-mono-tabular">{g.department_code}</td>
                          <td className="py-2.5 px-2 font-mono-tabular">{g.gpa_value.toFixed(2)}</td>
                          <td className="py-2.5 px-2 text-end whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setCropTarget({
                                    kind: 'graduate',
                                    id: g.id,
                                    url: g.photo_url,
                                    fx: g.focal_x,
                                    fy: g.focal_y,
                                  })
                                }
                                className="px-2.5 py-1 rounded surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
                              >
                                {lang === 'ar' ? 'الصورة' : 'Photo'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingGrad({ ...g, custom_fields: { ...g.custom_fields } })}
                                className="px-2.5 py-1 rounded surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
                              >
                                {lang === 'ar' ? 'تعديل' : 'Edit'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updatePortalState((prev) => ({
                                    ...prev,
                                    graduates: prev.graduates.filter((x) => x.id !== g.id),
                                  }))
                                }
                                className="p-1.5 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: SECTION 2 DYNAMIC BUILDER */}
          {activeTab === 'section2_builder' && (
            <AdminSection2BuilderTab
              state={state}
              lang={lang}
              onUpdate={updatePortalState}
              onToast={showToast}
            />
          )}

          {/* TAB 5: DEPARTMENTS */}
          {activeTab === 'departments' && (
            <div className="surface-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">{lang === 'ar' ? 'إدارة الأقسام العلمية' : 'Academic Departments'}</h3>
                <button
                  type="button"
                  onClick={() => {
                    const nextId = Math.max(0, ...state.departments.map((d) => d.id)) + 1;
                    updatePortalState((prev) => ({
                      ...prev,
                      departments: [
                        ...prev.departments,
                        {
                          id: nextId,
                          code: `D${nextId}`,
                          name_ar: 'قسم جديد',
                          name_en: 'New Department',
                          head_name_ar: '',
                          head_name_en: '',
                          accent_color: '#D4AF37',
                          display_order: prev.departments.length + 1,
                          is_visible: true,
                        },
                      ],
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إضافة قسم' : 'Add Department'}</span>
                </button>
              </div>
              <div className="space-y-3">
                {state.departments.map((d) => (
                  <div key={d.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 items-center">
                    <input
                      type="text"
                      value={d.code}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          departments: prev.departments.map((x) => (x.id === d.id ? { ...x, code: e.target.value } : x)),
                        }))
                      }
                      className="md:col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-mono-tabular bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                    <input
                      type="text"
                      value={d.name_ar}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          departments: prev.departments.map((x) => (x.id === d.id ? { ...x, name_ar: e.target.value } : x)),
                        }))
                      }
                      className="md:col-span-4 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                    <input
                      type="text"
                      value={d.name_en}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          departments: prev.departments.map((x) => (x.id === d.id ? { ...x, name_en: e.target.value } : x)),
                        }))
                      }
                      className="md:col-span-4 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                    <div className="md:col-span-2 flex items-center justify-end gap-2">
                      <input
                        type="color"
                        value={d.accent_color}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            departments: prev.departments.map((x) => (x.id === d.id ? { ...x, accent_color: e.target.value } : x)),
                          }))
                        }
                        className="w-8 h-8 rounded bg-transparent cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePortalState((prev) => ({
                            ...prev,
                            departments: prev.departments.filter((x) => x.id !== d.id),
                          }))
                        }
                        className="p-1.5 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: FACULTY & DOCTORS */}
          {activeTab === 'faculty' && (
            <div className="surface-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">{lang === 'ar' ? 'جدار تقدير الأساتذة والدكاترة' : 'Faculty & Doctors Appreciation Wall'}</h3>
                <button
                  type="button"
                  onClick={() => {
                    const nextId = Math.max(0, ...state.faculty.map((f) => f.id)) + 1;
                    setEditingFaculty({
                      id: nextId,
                      display_order: state.faculty.length + 1,
                      full_name_ar: '',
                      full_name_en: '',
                      academic_title_ar: 'عضو هيئة تدريس',
                      academic_title_en: 'Faculty Member',
                      department_ar: 'نظم المعلومات الإدارية',
                      department_en: 'Information Systems',
                      role_ar: '',
                      role_en: '',
                      message_ar: '',
                      message_en: '',
                      photo_url: '/assets/demo/prof_01.svg',
                      focal_x: 50,
                      focal_y: 28,
                      is_dean_highlight: false,
                      is_featured: false,
                      is_visible: true,
                      is_demo: false,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إضافة دكتور / أستاذ' : 'Add Faculty Member'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedFaculty.map((f) => (
                  <div key={f.id} className="flex items-center gap-4 p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-hairline)]">
                    <img src={f.photo_url} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-[var(--gold-400)] truncate">
                        {lang === 'ar' ? f.academic_title_ar : f.academic_title_en}
                      </div>
                      <div className="font-semibold text-sm text-[var(--text-primary)] truncate">
                        {lang === 'ar' ? f.full_name_ar : f.full_name_en}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCropTarget({
                              kind: 'faculty',
                              id: f.id,
                              url: f.photo_url,
                              fx: f.focal_x,
                              fy: f.focal_y,
                            })
                          }
                          className="px-2.5 py-1 rounded text-[11px] surface-elevated cursor-pointer"
                        >
                          {lang === 'ar' ? 'تغيير الصورة' : 'Photo'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingFaculty({ ...f })}
                          className="px-2.5 py-1 rounded text-[11px] surface-elevated cursor-pointer"
                        >
                          {lang === 'ar' ? 'تعديل' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePortalState((prev) => ({
                              ...prev,
                              faculty: prev.faculty.filter((x) => x.id !== f.id),
                            }))
                          }
                          className="p-1 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: CAREER HORIZONS */}
          {activeTab === 'horizons' && (
            <div className="surface-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold">{lang === 'ar' ? 'آفاق ما بعد التخرج وخرائط المسارات' : 'Post-Graduation Career Horizons'}</h3>
              <div className="space-y-3">
                {state.horizons.map((h) => (
                  <div key={h.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-[var(--bg-elevated)]/60 items-center">
                    <input
                      type="text"
                      value={h.title_ar}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          horizons: prev.horizons.map((x) => (x.id === h.id ? { ...x, title_ar: e.target.value } : x)),
                        }))
                      }
                      className="md:col-span-4 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                    <input
                      type="text"
                      value={h.title_en}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          horizons: prev.horizons.map((x) => (x.id === h.id ? { ...x, title_en: e.target.value } : x)),
                        }))
                      }
                      className="md:col-span-4 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                    <div className="md:col-span-4 flex items-center justify-end gap-3">
                      <input
                        type="color"
                        value={h.accent_color}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            horizons: prev.horizons.map((x) => (x.id === h.id ? { ...x, accent_color: e.target.value } : x)),
                          }))
                        }
                        className="w-8 h-8 rounded cursor-pointer"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={h.is_visible}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              horizons: prev.horizons.map((x) => (x.id === h.id ? { ...x, is_visible: e.target.checked } : x)),
                            }))
                          }
                          className="accent-[var(--gold-400)]"
                        />
                        <span>{lang === 'ar' ? 'ظاهر' : 'Visible'}</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: PROGRAM TIMELINE & STAGE SCENES */}
          {activeTab === 'program_scenes' && (
            <div className="space-y-6">
              <div className="surface-panel rounded-2xl p-6 space-y-3">
                <h3 className="font-display text-lg font-bold">{lang === 'ar' ? 'البرنامج الزمني للحفل' : 'Ceremony Run-of-Show Timeline'}</h3>
                {state.timeline.map((step) => (
                  <div key={step.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 items-center">
                    <input
                      type="text"
                      value={step.time_slot}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          timeline: prev.timeline.map((t) => (t.id === step.id ? { ...t, time_slot: e.target.value } : t)),
                        }))
                      }
                      className="md:col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-mono-tabular bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                    <input
                      type="text"
                      value={lang === 'ar' ? step.title_ar : step.title_en}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          timeline: prev.timeline.map((t) =>
                            t.id === step.id
                              ? lang === 'ar'
                                ? { ...t, title_ar: e.target.value }
                                : { ...t, title_en: e.target.value }
                              : t
                          ),
                        }))
                      }
                      className="md:col-span-7 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                    <select
                      value={step.status}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          timeline: prev.timeline.map((t) =>
                            t.id === step.id
                              ? { ...t, status: e.target.value as 'completed' | 'active' | 'upcoming' }
                              : t
                          ),
                        }))
                      }
                      className="md:col-span-3 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    >
                      <option value="completed">Completed</option>
                      <option value="active">Active Now</option>
                      <option value="upcoming">Upcoming</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 9: GSAP MOTION STUDIO */}
          {activeTab === 'animations' && (
            <AdminMotionStudioTab state={state} lang={lang} isRtl={isRtl} onUpdate={updatePortalState} />
          )}

          {/* TAB 10: MEDIA & FULL-SITE JSON SNAPSHOTS */}
          {activeTab === 'media_snapshots' && (
            <div className="space-y-6">
              <div className="surface-panel rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-lg font-bold">
                  {lang === 'ar' ? 'النسخ الاحتياطي الكامل للموقع (JSON Snapshot)' : 'Portable Full-Site JSON Snapshot Backup & Restore'}
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={exportFullSnapshot}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'تصدير نسخة احتياطية كاملة (JSON)' : 'Export Full JSON Snapshot'}</span>
                  </button>

                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)] cursor-pointer">
                    <Upload className="w-4 h-4 text-[var(--gold-400)]" />
                    <span>{lang === 'ar' ? 'استعادة من ملف JSON' : 'Restore JSON Snapshot'}</span>
                    <input type="file" accept="application/json" onChange={handleImportSnapshotFile} className="hidden" />
                  </label>

                  <button
                    type="button"
                    onClick={async () => {
                      await resetPortalState();
                      showToast(lang === 'ar' ? 'تمت استعادة البيانات الافتراضية الكاملة' : 'Restored default 48-graduate seed data');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium surface-elevated cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'إعادة ضبط البيانات الافتراضية' : 'Reset to Default Seed'}</span>
                  </button>
                </div>

                {/* Purge Demo Records */}
                <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={purgeConfirm}
                    onChange={(e) => setPurgeConfirm(e.target.value)}
                    placeholder="Type PURGE DEMO"
                    className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] w-48"
                  />
                  <button
                    type="button"
                    disabled={purgeConfirm !== 'PURGE DEMO'}
                    onClick={() => {
                      updatePortalState((prev) => ({
                        ...prev,
                        graduates: prev.graduates.filter((g) => !g.is_demo),
                        faculty: prev.faculty.filter((f) => !f.is_demo),
                      }));
                      setPurgeConfirm('');
                      showToast('Demo records purged');
                    }}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600/80 text-white disabled:opacity-35 cursor-pointer"
                  >
                    {lang === 'ar' ? 'حذف السجلات التجريبية' : 'Purge Demo Records'}
                  </button>
                </div>
              </div>

              <div className="surface-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold">{lang === 'ar' ? 'مكتبة الوسائط المحلية' : 'Local Media Library'}</h3>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'رفع صورة' : 'Upload Image'}</span>
                    <input type="file" accept="image/*" onChange={handleUploadMedia} className="hidden" />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                  {state.mediaLibrary.map((m) => (
                    <div key={m.id} className="rounded-xl overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                      <div className="aspect-square bg-black/30">
                        <img src={m.url} alt={m.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-2 text-[11px] truncate text-[var(--text-secondary)]">{m.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Bilingual Graduate Edit Drawer */}
      {editingGrad && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingGrad(null)}
        >
          <form
            onSubmit={saveGraduateDrawer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl h-full bg-[var(--bg-surface)] border-s border-[var(--border-strong)] p-6 overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <h3 className="font-display text-xl font-bold">
                {lang === 'ar' ? 'محرر بيانات الخريج' : 'Graduate Profile Editor'} #{editingGrad.stage_number}
              </h3>
              <button type="button" onClick={() => setEditingGrad(null)} className="p-1.5 rounded-lg surface-elevated cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Full Name (AR)</label>
                <input
                  required
                  value={editingGrad.full_name_ar}
                  onChange={(e) => setEditingGrad({ ...editingGrad, full_name_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Full Name (EN)</label>
                <input
                  required
                  value={editingGrad.full_name_en}
                  onChange={(e) => setEditingGrad({ ...editingGrad, full_name_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Department</label>
                <select
                  value={editingGrad.department_code}
                  onChange={(e) => setEditingGrad({ ...editingGrad, department_code: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                >
                  {state.departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} — {d.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">GPA</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={4}
                  value={editingGrad.gpa_value}
                  onChange={(e) => setEditingGrad({ ...editingGrad, gpa_value: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Capstone Project (AR)</label>
                <input
                  value={editingGrad.project_title_ar}
                  onChange={(e) => setEditingGrad({ ...editingGrad, project_title_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Capstone Project (EN)</label>
                <input
                  value={editingGrad.project_title_en}
                  onChange={(e) => setEditingGrad({ ...editingGrad, project_title_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Quote (AR)</label>
                <input
                  value={editingGrad.quote_ar}
                  onChange={(e) => setEditingGrad({ ...editingGrad, quote_ar: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Quote (EN)</label>
                <input
                  value={editingGrad.quote_en}
                  onChange={(e) => setEditingGrad({ ...editingGrad, quote_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                />
              </div>
            </div>

            {/* Dynamic Section 2 Custom Fields inside Graduate Editor */}
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
              <div className="text-xs font-semibold text-[var(--gold-400)]">
                {lang === 'ar' ? 'الحقول المخصصة للقسم الثاني' : 'Dynamic Section 2 Custom Fields'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.section2Fields.map((f) => (
                  <div key={f.id}>
                    <label className="block text-xs text-[var(--text-muted)] mb-1">
                      {lang === 'ar' ? f.label_ar : f.label_en}
                    </label>
                    <input
                      value={editingGrad.custom_fields[f.field_key] || ''}
                      onChange={(e) =>
                        setEditingGrad({
                          ...editingGrad,
                          custom_fields: { ...editingGrad.custom_fields, [f.field_key]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingGrad.is_valedictorian}
                  onChange={(e) => setEditingGrad({ ...editingGrad, is_valedictorian: e.target.checked })}
                  className="accent-[var(--gold-400)]"
                />
                <span>Valedictorian</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingGrad.is_visible}
                  onChange={(e) => setEditingGrad({ ...editingGrad, is_visible: e.target.checked })}
                  className="accent-[var(--gold-400)]"
                />
                <span>Visible on Stage</span>
              </label>
            </div>

            <div className="flex gap-3 pt-4 border-t border-[var(--border-hairline)]">
              <button type="submit" className="flex-1 py-2.5 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer">
                {lang === 'ar' ? 'حفظ التغييرات' : 'Save Graduate'}
              </button>
              <button
                type="button"
                onClick={() => setEditingGrad(null)}
                className="px-4 py-2.5 rounded-lg text-xs surface-elevated cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Faculty Edit Drawer */}
      {editingFaculty && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingFaculty(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const exists = state.faculty.some((f) => f.id === editingFaculty.id);
              updatePortalState((prev) => ({
                ...prev,
                faculty: exists
                  ? prev.faculty.map((f) => (f.id === editingFaculty.id ? editingFaculty : f))
                  : [...prev.faculty, editingFaculty],
              }));
              setEditingFaculty(null);
              showToast('Faculty saved');
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl h-full bg-[var(--bg-surface)] border-s border-[var(--border-strong)] p-6 overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <h3 className="font-display text-xl font-bold">
                {lang === 'ar' ? 'تعديل بيانات عضو هيئة التدريس' : 'Edit Faculty Member'}
              </h3>
              <button type="button" onClick={() => setEditingFaculty(null)} className="p-1.5 rounded-lg surface-elevated cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                required
                placeholder="Full Name (AR)"
                value={editingFaculty.full_name_ar}
                onChange={(e) => setEditingFaculty({ ...editingFaculty, full_name_ar: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
              />
              <input
                required
                placeholder="Full Name (EN)"
                value={editingFaculty.full_name_en}
                onChange={(e) => setEditingFaculty({ ...editingFaculty, full_name_en: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
              />
              <input
                placeholder="Academic Title (AR)"
                value={editingFaculty.academic_title_ar}
                onChange={(e) => setEditingFaculty({ ...editingFaculty, academic_title_ar: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
              />
              <input
                placeholder="Academic Title (EN)"
                value={editingFaculty.academic_title_en}
                onChange={(e) => setEditingFaculty({ ...editingFaculty, academic_title_en: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
              />
              <textarea
                rows={3}
                placeholder="Tribute Message (AR)"
                value={editingFaculty.message_ar}
                onChange={(e) => setEditingFaculty({ ...editingFaculty, message_ar: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
              />
              <textarea
                rows={3}
                placeholder="Tribute Message (EN)"
                value={editingFaculty.message_en}
                onChange={(e) => setEditingFaculty({ ...editingFaculty, message_en: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
              />
              <div className="flex gap-4">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingFaculty.is_dean_highlight}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, is_dean_highlight: e.target.checked })}
                    className="accent-[var(--gold-400)]"
                  />
                  <span>Dean Spotlight</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingFaculty.is_featured}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, is_featured: e.target.checked })}
                    className="accent-[var(--gold-400)]"
                  />
                  <span>Featured Gold Frame</span>
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-[var(--border-hairline)]">
              <button type="submit" className="flex-1 py-2.5 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer">
                {lang === 'ar' ? 'حفظ' : 'Save Faculty'}
              </button>
              <button type="button" onClick={() => setEditingFaculty(null)} className="px-4 py-2.5 rounded-lg text-xs surface-elevated cursor-pointer">
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Shared Photo Crop & Focal-Point Studio */}
      <PhotoCropModal
        open={cropTarget !== null}
        initialUrl={cropTarget?.url || ''}
        initialFocalX={cropTarget?.fx ?? 50}
        initialFocalY={cropTarget?.fy ?? 30}
        lang={lang}
        onClose={() => setCropTarget(null)}
        onSave={(photoUrl, focalX, focalY) => {
          if (!cropTarget) return;
          if (cropTarget.kind === 'graduate') {
            updatePortalState((prev) => ({
              ...prev,
              graduates: prev.graduates.map((g) =>
                g.id === cropTarget.id ? { ...g, photo_url: photoUrl, focal_x: focalX, focal_y: focalY } : g
              ),
            }));
          } else {
            updatePortalState((prev) => ({
              ...prev,
              faculty: prev.faculty.map((f) =>
                f.id === cropTarget.id ? { ...f, photo_url: photoUrl, focal_x: focalX, focal_y: focalY } : f
              ),
            }));
          }
          setCropTarget(null);
          showToast(lang === 'ar' ? 'تم تحديث الصورة ونقطة التركيز' : 'Portrait & focal point updated');
        }}
      />
    </div>
  );
};

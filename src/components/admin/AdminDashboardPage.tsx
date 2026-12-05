import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Camera,
  Compass,
  Crop,
  Download,
  ExternalLink,
  Images,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { SCREEN_PROFILES, THEME_PALETTES } from '../../data/seedData';
import type { ClassMemory, FacultyMember, Graduate, PaletteKey, PortalState } from '../../types';
import { computeBalancedMosaic } from '../../lib/mosaicMath';
import { resolveMemoryPhoto } from '../../lib/editorialMedia';
import { PhotoCropModal } from './PhotoCropModal';
import { AdminSection2BuilderTab } from './AdminSection2BuilderTab';
import { AdminMotionStudioTab } from './AdminMotionStudioTab';

interface AdminDashboardPageProps {
  onNavigateRoute: (path: string) => void;
}

type AdminTab =
  | 'students'
  | 'card_sections'
  | 'faculty'
  | 'countdown_slides'
  | 'career_erd'
  | 'design_settings';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigateRoute }) => {
  const { state, lang, isRtl, setLang, setPalette, updatePortalState, resetPortalState, restoreSnapshot } =
    usePortal();

  const [activeTab, setActiveTab] = useState<AdminTab>('students');
  const [toast, setToast] = useState('');
  const [gradSearch, setGradSearch] = useState('');
  const [selectedGradId, setSelectedGradId] = useState<number>(() => state.graduates[0]?.id ?? 1);
  const [selectedFacultyId, setSelectedFacultyId] = useState<number>(() => state.faculty[0]?.id ?? 1);
  const [simProfileKey, setSimProfileKey] = useState('fhd_1080p');
  const [dragPhotoOver, setDragPhotoOver] = useState(false);

  const studentPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const facultyPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const [cropTarget, setCropTarget] = useState<
    | { kind: 'graduate'; id: number; url: string; fx: number; fy: number }
    | { kind: 'faculty'; id: number; url: string; fx: number; fy: number }
    | null
  >(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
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

  const activeGrad =
    sortedGrads.find((g) => g.id === selectedGradId) || sortedGrads[0] || null;

  const sortedBlocks = useMemo(
    () => [...state.section2Blocks].sort((a, b) => a.display_order - b.display_order),
    [state.section2Blocks]
  );

  const sortedFaculty = useMemo(
    () => [...state.faculty].sort((a, b) => a.display_order - b.display_order),
    [state.faculty]
  );

  const activeFaculty =
    sortedFaculty.find((f) => f.id === selectedFacultyId) || sortedFaculty[0] || null;

  const sortedMemories = useMemo(
    () => [...state.memories].sort((a, b) => a.display_order - b.display_order),
    [state.memories]
  );

  const sortedHorizons = useMemo(
    () => [...state.horizons].sort((a, b) => a.display_order - b.display_order),
    [state.horizons]
  );

  const simProfile = SCREEN_PROFILES.find((p) => p.key === simProfileKey) || SCREEN_PROFILES[1];
  const simResult = useMemo(
    () =>
      computeBalancedMosaic({
        totalCount: state.graduates.filter((g) => g.is_visible).length,
        viewportWidth: simProfile.w,
        targetHeight: simProfile.h,
        minTileWidth: state.settings.mosaic_min_tile_w,
        minTileHeight: state.settings.mosaic_min_tile_h,
        gutter: state.settings.mosaic_gutter,
        aspectRatio: state.settings.mosaic_aspect_ratio,
        batchSize: state.settings.mosaic_batch_size,
      }),
    [state.graduates, simProfile, state.settings]
  );

  const updateGraduate = (id: number, patch: Partial<Graduate>) => {
    updatePortalState((prev) => ({
      ...prev,
      graduates: prev.graduates.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  };

  const updateGraduateCustomField = (id: number, key: string, value: string) => {
    updatePortalState((prev) => ({
      ...prev,
      graduates: prev.graduates.map((g) =>
        g.id === id ? { ...g, custom_fields: { ...g.custom_fields, [key]: value } } : g
      ),
    }));
  };

  const readFileAsDataUrl = (file: File, onLoaded: (url: string) => void) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoaded(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleQuickStudentPhoto = (file?: File | null) => {
    if (!file || !activeGrad) return;
    readFileAsDataUrl(file, (dataUrl) => {
      updateGraduate(activeGrad.id, { photo_url: dataUrl, gallery_photos: [dataUrl] });
      showToast(lang === 'ar' ? 'تم تحديث صورة الطالب بنجاح' : 'Student photo updated');
    });
  };

  const handleQuickFacultyPhoto = (file?: File | null) => {
    if (!file || !activeFaculty) return;
    readFileAsDataUrl(file, (dataUrl) => {
      updatePortalState((prev) => ({
        ...prev,
        faculty: prev.faculty.map((f) =>
          f.id === activeFaculty.id ? { ...f, photo_url: dataUrl } : f
        ),
      }));
      showToast(lang === 'ar' ? 'تم تحديث صورة الأستاذ بنجاح' : 'Faculty photo updated');
    });
  };

  const handleSlidePhotoUpload = (slideId: number, file?: File | null) => {
    if (!file) return;
    readFileAsDataUrl(file, (dataUrl) => {
      updatePortalState((prev) => ({
        ...prev,
        memories: prev.memories.map((m) => (m.id === slideId ? { ...m, photo_url: dataUrl } : m)),
      }));
      showToast(lang === 'ar' ? 'تم تحديث صورة السلايد' : 'Slide photo updated');
    });
  };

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
  };

  const addNewGraduate = () => {
    const nextId = Math.max(0, ...state.graduates.map((g) => g.id)) + 1;
    const nextOrder = state.graduates.length + 1;
    const newGrad: Graduate = {
      id: nextId,
      display_order: nextOrder,
      stage_number: String(nextOrder).padStart(3, '0'),
      full_name_ar: lang === 'ar' ? `طالب جديد ${nextOrder}` : `New Student ${nextOrder}`,
      full_name_en: `New Student ${nextOrder}`,
      nickname_ar: `دفعة ${state.settings.brand_mark}`,
      nickname_en: `Class of ${state.settings.class_year}`,
      department_code: state.departments[0]?.code || 'MIS',
      specialization_ar: '',
      specialization_en: '',
      gpa_value: 3.7,
      gpa_honors_ar: 'امتياز',
      gpa_honors_en: 'Excellent',
      project_title_ar: '',
      project_title_en: '',
      project_summary_ar: '',
      project_summary_en: '',
      tech_stack: [],
      quote_ar: '',
      quote_en: '',
      dedication_ar: '',
      dedication_en: '',
      achievements: [],
      custom_fields: {},
      photo_url: `/assets/demo/grad_${String(((nextOrder - 1) % 23) + 1).padStart(2, '0')}.svg`,
      focal_x: 50,
      focal_y: 28,
      gallery_photos: [],
      is_valedictorian: false,
      is_featured: false,
      is_visible: true,
      is_demo: false,
    };
    updatePortalState((prev) => ({ ...prev, graduates: [...prev.graduates, newGrad] }));
    setSelectedGradId(nextId);
    showToast(lang === 'ar' ? 'تمت إضافة طالب جديد' : 'New student added');
  };

  const deleteGraduate = (id: number) => {
    const remaining = sortedGrads.filter((g) => g.id !== id);
    updatePortalState((prev) => ({
      ...prev,
      graduates: remaining.map((g, i) => ({
        ...g,
        display_order: i + 1,
        stage_number: String(i + 1).padStart(3, '0'),
      })),
    }));
    if (remaining.length > 0) setSelectedGradId(remaining[0].id);
    showToast(lang === 'ar' ? 'تم حذف الطالب' : 'Student deleted');
  };

  const addNewFaculty = () => {
    const nextId = Math.max(0, ...state.faculty.map((f) => f.id)) + 1;
    const item: FacultyMember = {
      id: nextId,
      display_order: state.faculty.length + 1,
      full_name_ar: 'د. عضو هيئة تدريس جديد',
      full_name_en: 'Dr. New Faculty Member',
      academic_title_ar: 'عضو هيئة تدريس',
      academic_title_en: 'Faculty Member',
      department_ar: 'نظم المعلومات الإدارية',
      department_en: 'MIS',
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
    };
    updatePortalState((prev) => ({ ...prev, faculty: [...prev.faculty, item] }));
    setSelectedFacultyId(nextId);
    showToast(lang === 'ar' ? 'تمت إضافة دكتور جديد' : 'Faculty member added');
  };

  const addNewSlide = () => {
    const nextId = Math.max(0, ...state.memories.map((m) => m.id)) + 1;
    const slide: ClassMemory = {
      id: nextId,
      display_order: state.memories.length + 1,
      year_label: state.settings.class_year,
      badge_ar: 'لحظة من الدفعة',
      badge_en: 'Class Moment',
      title_ar: 'سلايد ذكريات جديد',
      title_en: 'New Memory Slide',
      story_ar: 'تعليق قصير يظهر على شاشة البروجكتور أثناء العد التنازلي.',
      story_en: 'Short caption shown on the projector during countdown.',
      photo_url: '/assets/demo/grad_01.svg',
      accent_color: '#D4AF37',
      is_visible: true,
    };
    updatePortalState((prev) => ({ ...prev, memories: [...prev.memories, slide] }));
    showToast(lang === 'ar' ? 'تمت إضافة سلايد جديد' : 'New countdown slide added');
  };

  const moveSlide = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= sortedMemories.length) return;
    const copy = [...sortedMemories];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updatePortalState((prev) => ({
      ...prev,
      memories: copy.map((m, i) => ({ ...m, display_order: i + 1 })),
    }));
  };

  const exportRosterCsv = () => {
    const header = ['order', 'stage_number', 'full_name_ar', 'full_name_en', 'department', 'gpa'];
    const rows = sortedGrads.map((g) =>
      [g.display_order, g.stage_number, g.full_name_ar, g.full_name_en, g.department_code, g.gpa_value]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '12dec-students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportFullSnapshot = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `12dec-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(lang === 'ar' ? 'تم حفظ نسخة احتياطية JSON' : 'Backup JSON downloaded');
  };

  const handleImportSnapshotFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortalState;
        const ok = await restoreSnapshot(parsed);
        showToast(ok ? (lang === 'ar' ? 'تم استرجاع النسخة الاحتياطية' : 'Backup restored') : 'Invalid JSON');
      } catch {
        showToast('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  };

  const navItems: Array<{ key: AdminTab; ar: string; en: string; icon: React.ReactNode; badge?: number }> = [
    { key: 'students', ar: 'الطلاب وصورهم', en: 'Students & Photos', icon: <Users className="w-4 h-4" />, badge: state.graduates.length },
    { key: 'card_sections', ar: 'أقسام بطاقة الطالب', en: 'Student Card Sections', icon: <Layers className="w-4 h-4" />, badge: state.section2Blocks.filter((b) => b.is_visible).length },
    { key: 'faculty', ar: 'الأساتذة والدكاترة', en: 'Faculty', icon: <Award className="w-4 h-4" />, badge: state.faculty.length },
    { key: 'countdown_slides', ar: 'سلايدز العد التنازلي', en: 'Countdown Slides', icon: <Images className="w-4 h-4" />, badge: state.memories.length },
    { key: 'career_erd', ar: 'مخطط المسارات', en: 'Career ERD Map', icon: <Compass className="w-4 h-4" />, badge: state.horizons.length },
    { key: 'design_settings', ar: 'الهوية والألوان والحركة', en: 'Theme, Identity & Motion', icon: <Sliders className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col lg:flex-row">
      {/* Clean 6-Tab Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-[var(--bg-surface)] border-b lg:border-b-0 lg:border-e border-[var(--border-hairline)] flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between px-2 pb-4 mb-4 border-b border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => onNavigateRoute('/')}
              className="font-display text-xl font-bold text-[var(--gold-400)] cursor-pointer"
            >
              {state.settings.brand_mark}
            </button>
            <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
              {lang === 'ar' ? 'الإدارة' : 'Admin'}
            </span>
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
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
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-gold-solid cursor-pointer"
          >
            {lang === 'ar' ? 'وحدة التحكم المباشر' : 'Live Controller'}
          </button>
          <a
            href="/stage"
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 rounded-xl text-xs font-medium surface-elevated text-center hover:border-[var(--border-strong)]"
          >
            {lang === 'ar' ? 'شاشة البروجكتور /stage' : 'Projector Screen /stage'}
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            {lang === 'ar'
              ? navItems.find((n) => n.key === activeTab)?.ar
              : navItems.find((n) => n.key === activeTab)?.en}
          </h1>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateRoute('/')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
            >
              <span>{lang === 'ar' ? 'معاينة الموقع' : 'Preview Site'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="px-3 py-2 rounded-lg text-xs border border-[var(--border-subtle)] cursor-pointer"
            >
              {lang === 'ar' ? 'EN' : 'العربية'}
            </button>
          </div>
        </header>

        {toast && (
          <div className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-[var(--gold-400)]/15 border border-[var(--gold-400)] text-xs font-medium text-[var(--gold-300)]">
            {toast}
          </div>
        )}

        <main className="flex-1 p-5 lg:p-6 overflow-y-auto space-y-6">
          {/* TAB 1: STUDENTS & SINGLE-PHOTO EDITOR (Split Master-Detail) */}
          {activeTab === 'students' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Master List */}
              <div className="xl:col-span-4 surface-panel rounded-2xl overflow-hidden flex flex-col xl:max-h-[calc(100vh-140px)]">
                <div className="p-4 border-b border-[var(--border-hairline)] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={addNewGraduate}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gold-solid cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'إضافة طالب جديد' : 'Add Student'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportRosterCsv}
                      title="Export CSV"
                      className="p-2 rounded-xl surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      type="search"
                      value={gradSearch}
                      onChange={(e) => setGradSearch(e.target.value)}
                      placeholder={lang === 'ar' ? 'بحث بالاسم أو القسم...' : 'Search student...'}
                      className="w-full ps-9 pe-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)]">
                  {filteredGrads.map((g) => {
                    const masterIdx = sortedGrads.findIndex((x) => x.id === g.id);
                    const isSelected = activeGrad?.id === g.id;
                    return (
                      <div
                        key={g.id}
                        onClick={() => setSelectedGradId(g.id)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--gold-400)]/15 border-s-2 border-[var(--gold-400)]'
                            : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <img
                          src={g.photo_url}
                          alt=""
                          className="w-10 h-12 rounded-lg object-cover shrink-0 border border-[var(--border-hairline)]"
                          style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-mono-tabular text-[var(--gold-400)]">
                            #{g.stage_number} · {g.department_code}
                          </div>
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {lang === 'ar' ? g.full_name_ar : g.full_name_en}
                          </div>
                        </div>
                        <div
                          className="flex flex-col gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => moveGraduate(masterIdx, -1)}
                            disabled={masterIdx === 0}
                            className="p-0.5 rounded bg-[var(--bg-elevated)] disabled:opacity-25 cursor-pointer"
                            aria-label="Move Up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveGraduate(masterIdx, 1)}
                            disabled={masterIdx === sortedGrads.length - 1}
                            className="p-0.5 rounded bg-[var(--bg-elevated)] disabled:opacity-25 cursor-pointer"
                            aria-label="Move Down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Live Detail Editor */}
              {activeGrad ? (
                <div className="xl:col-span-8 surface-panel rounded-2xl p-6 space-y-6">
                  {/* Single Portrait Upload Zone + Core Identity */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pb-6 border-b border-[var(--border-hairline)]">
                    {/* Single Photo Upload Card */}
                    <div className="md:col-span-4 space-y-2.5">
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragPhotoOver(true);
                        }}
                        onDragLeave={() => setDragPhotoOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragPhotoOver(false);
                          handleQuickStudentPhoto(e.dataTransfer.files?.[0]);
                        }}
                        onClick={() => studentPhotoInputRef.current?.click()}
                        className={`group relative aspect-[4/5] rounded-2xl overflow-hidden border-2 transition-colors cursor-pointer bg-[#06070B] ${
                          dragPhotoOver
                            ? 'border-[var(--gold-400)]'
                            : 'border-[var(--border-subtle)] hover:border-[var(--gold-400)]'
                        }`}
                      >
                        <img
                          src={activeGrad.photo_url}
                          alt={activeGrad.full_name_ar}
                          className="w-full h-full object-cover"
                          style={{ objectPosition: `${activeGrad.focal_x}% ${activeGrad.focal_y}%` }}
                        />
                        <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-center p-4">
                          <Camera className="w-6 h-6 text-[var(--gold-400)] mb-2" />
                          <span className="text-xs font-semibold text-white">
                            {lang === 'ar' ? 'اضغط أو اسحب صورة جديدة' : 'Click or drop new photo'}
                          </span>
                        </div>
                        <input
                          ref={studentPhotoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={(e) => handleQuickStudentPhoto(e.target.files?.[0])}
                          className="hidden"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => studentPhotoInputRef.current?.click()}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'تغيير الصورة' : 'Upload'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCropTarget({
                              kind: 'graduate',
                              id: activeGrad.id,
                              url: activeGrad.photo_url,
                              fx: activeGrad.focal_x,
                              fy: activeGrad.focal_y,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs surface-elevated hover:border-[var(--border-strong)] cursor-pointer"
                        >
                          <Crop className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                          <span>{lang === 'ar' ? 'قص وتركيز' : 'Crop'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Core Identity Fields */}
                    <div className="md:col-span-8 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono-tabular text-[var(--gold-400)]">
                          #{activeGrad.stage_number} · {lang === 'ar' ? 'البيانات الأساسية' : 'Core Identity'}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteGraduate(activeGrad.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'حذف الطالب' : 'Delete'}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                            {lang === 'ar' ? 'الاسم بالعربي' : 'Arabic Name'}
                          </label>
                          <input
                            type="text"
                            value={activeGrad.full_name_ar}
                            onChange={(e) => updateGraduate(activeGrad.id, { full_name_ar: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                            {lang === 'ar' ? 'الاسم بالإنجليزي' : 'English Name'}
                          </label>
                          <input
                            type="text"
                            value={activeGrad.full_name_en}
                            onChange={(e) => updateGraduate(activeGrad.id, { full_name_en: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                            {lang === 'ar' ? 'القسم' : 'Department'}
                          </label>
                          <select
                            value={activeGrad.department_code}
                            onChange={(e) => updateGraduate(activeGrad.id, { department_code: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                          >
                            {state.departments.map((d) => (
                              <option key={d.code} value={d.code}>
                                {d.code} — {lang === 'ar' ? d.name_ar : d.name_en}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                            {lang === 'ar' ? 'اللقب / السطر الفرعي' : 'Subtitle / Tag'}
                          </label>
                          <input
                            type="text"
                            value={lang === 'ar' ? activeGrad.nickname_ar : activeGrad.nickname_en}
                            onChange={(e) =>
                              updateGraduate(
                                activeGrad.id,
                                lang === 'ar' ? { nickname_ar: e.target.value } : { nickname_en: e.target.value }
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activeGrad.is_valedictorian}
                            onChange={(e) => updateGraduate(activeGrad.id, { is_valedictorian: e.target.checked })}
                            className="accent-[var(--gold-400)]"
                          />
                          <span>{lang === 'ar' ? 'من أوائل الدفعة' : 'Top of Class / Valedictorian'}</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activeGrad.is_visible}
                            onChange={(e) => updateGraduate(activeGrad.id, { is_visible: e.target.checked })}
                            className="accent-[var(--gold-400)]"
                          />
                          <span>{lang === 'ar' ? 'ظاهر في الموقع والبروجكتور' : 'Visible on Stage'}</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Profile Sections — Automatically Matches Active Section2Blocks! */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {lang === 'ar' ? 'محتوى أقسام بطاقة الطالب' : 'Active Student Card Sections'}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('card_sections')}
                        className="text-xs text-[var(--gold-400)] hover:underline cursor-pointer"
                      >
                        {lang === 'ar' ? 'تعديل / إضافة / حذف أسماء الأقسام ←' : 'Rename / Add / Remove Sections →'}
                      </button>
                    </div>

                    <div className="space-y-4">
                      {sortedBlocks
                        .filter((b) => b.is_visible && !['identity_header', 'hero_portrait', 'department_ribbon'].includes(b.block_type))
                        .map((block) => {
                          const title = lang === 'ar' ? block.title_ar : block.title_en;

                          if (block.block_type === 'specialization_gpa') {
                            return (
                              <div key={block.id} className="p-4 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-hairline)] space-y-3">
                                <div className="text-xs font-semibold text-[var(--gold-400)]">{title}</div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                                      {lang === 'ar' ? 'التخصص (عربي)' : 'Specialization (AR)'}
                                    </label>
                                    <input
                                      type="text"
                                      value={activeGrad.specialization_ar}
                                      onChange={(e) => updateGraduate(activeGrad.id, { specialization_ar: e.target.value })}
                                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                                      {lang === 'ar' ? 'التقدير (نص)' : 'Standing Text'}
                                    </label>
                                    <input
                                      type="text"
                                      value={lang === 'ar' ? activeGrad.gpa_honors_ar : activeGrad.gpa_honors_en}
                                      onChange={(e) =>
                                        updateGraduate(
                                          activeGrad.id,
                                          lang === 'ar'
                                            ? { gpa_honors_ar: e.target.value }
                                            : { gpa_honors_en: e.target.value }
                                        )
                                      }
                                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-[var(--text-muted)] mb-1">GPA</label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min={0}
                                      max={4}
                                      value={activeGrad.gpa_value}
                                      onChange={(e) => updateGraduate(activeGrad.id, { gpa_value: Number(e.target.value) })}
                                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] tabular-nums"
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          if (block.block_type === 'graduation_project') {
                            return (
                              <div key={block.id} className="p-4 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-hairline)] space-y-3">
                                <div className="text-xs font-semibold text-[var(--gold-400)]">{title}</div>
                                <input
                                  type="text"
                                  value={lang === 'ar' ? activeGrad.project_title_ar : activeGrad.project_title_en}
                                  onChange={(e) =>
                                    updateGraduate(
                                      activeGrad.id,
                                      lang === 'ar'
                                        ? { project_title_ar: e.target.value }
                                        : { project_title_en: e.target.value }
                                    )
                                  }
                                  placeholder={lang === 'ar' ? 'اسم المشروع' : 'Project title'}
                                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                />
                                <textarea
                                  rows={2}
                                  value={lang === 'ar' ? activeGrad.project_summary_ar : activeGrad.project_summary_en}
                                  onChange={(e) =>
                                    updateGraduate(
                                      activeGrad.id,
                                      lang === 'ar'
                                        ? { project_summary_ar: e.target.value }
                                        : { project_summary_en: e.target.value }
                                    )
                                  }
                                  placeholder={lang === 'ar' ? 'نبذة مختصرة عن المشروع' : 'Short project summary'}
                                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                />
                              </div>
                            );
                          }

                          if (block.block_type === 'tech_stack_chips') {
                            return (
                              <div key={block.id} className="p-4 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-hairline)] space-y-2">
                                <label className="block text-xs font-semibold text-[var(--gold-400)]">
                                  {title} <span className="text-[var(--text-muted)] font-normal">({lang === 'ar' ? 'مفصولة بفاصلة ,' : 'comma separated'})</span>
                                </label>
                                <input
                                  type="text"
                                  value={activeGrad.tech_stack.join(', ')}
                                  onChange={(e) =>
                                    updateGraduate(activeGrad.id, {
                                      tech_stack: e.target.value
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                />
                              </div>
                            );
                          }

                          if (block.block_type === 'favorite_quote') {
                            return (
                              <div key={block.id} className="p-4 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-hairline)] space-y-2">
                                <label className="block text-xs font-semibold text-[var(--gold-400)]">{title}</label>
                                <input
                                  type="text"
                                  value={lang === 'ar' ? activeGrad.quote_ar : activeGrad.quote_en}
                                  onChange={(e) =>
                                    updateGraduate(
                                      activeGrad.id,
                                      lang === 'ar' ? { quote_ar: e.target.value } : { quote_en: e.target.value }
                                    )
                                  }
                                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                />
                              </div>
                            );
                          }

                          if (block.block_type === 'mentor_dedication') {
                            return (
                              <div key={block.id} className="p-4 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-hairline)] space-y-2">
                                <label className="block text-xs font-semibold text-[var(--gold-400)]">{title}</label>
                                <input
                                  type="text"
                                  value={lang === 'ar' ? activeGrad.dedication_ar : activeGrad.dedication_en}
                                  onChange={(e) =>
                                    updateGraduate(
                                      activeGrad.id,
                                      lang === 'ar' ? { dedication_ar: e.target.value } : { dedication_en: e.target.value }
                                    )
                                  }
                                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                />
                              </div>
                            );
                          }

                          if (block.block_type === 'achievement_badges') {
                            return (
                              <div key={block.id} className="p-4 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-hairline)] space-y-2">
                                <label className="block text-xs font-semibold text-[var(--gold-400)]">
                                  {title} <span className="text-[var(--text-muted)] font-normal">({lang === 'ar' ? 'مفصولة بفاصلة ,' : 'comma separated'})</span>
                                </label>
                                <input
                                  type="text"
                                  value={activeGrad.achievements.join(', ')}
                                  onChange={(e) =>
                                    updateGraduate(activeGrad.id, {
                                      achievements: e.target.value
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                />
                              </div>
                            );
                          }

                          if (block.block_type === 'custom_field_block' && block.field_key) {
                            const fKey = block.field_key;
                            const val = activeGrad.custom_fields?.[fKey] || '';
                            return (
                              <div key={block.id} className="p-4 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-hairline)] space-y-2">
                                <label className="block text-xs font-semibold text-[var(--gold-400)]">{title}</label>
                                {block.field_type === 'paragraph' ? (
                                  <textarea
                                    rows={2}
                                    value={val}
                                    onChange={(e) => updateGraduateCustomField(activeGrad.id, fKey, e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    value={val}
                                    onChange={(e) => updateGraduateCustomField(activeGrad.id, fKey, e.target.value)}
                                    placeholder={block.field_type === 'url' ? 'https://...' : ''}
                                    className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                                  />
                                )}
                              </div>
                            );
                          }

                          return null;
                        })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="xl:col-span-8 surface-panel rounded-2xl p-12 text-center text-sm text-[var(--text-muted)]">
                  {lang === 'ar' ? 'أضف أول طالب للبدء' : 'Add your first student to get started'}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: STUDENT CARD SECTIONS & DEPARTMENTS */}
          {activeTab === 'card_sections' && (
            <div className="space-y-6">
              <AdminSection2BuilderTab
                state={state}
                lang={lang}
                onUpdate={updatePortalState}
                onToast={showToast}
              />

              {/* Compact Departments Manager */}
              <div className="surface-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold">
                    {lang === 'ar' ? 'الأقسام العلمية (للفلترة والتصنيف)' : 'Academic Departments'}
                  </h3>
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
                            name_en: 'New Dept',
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
                    <span>{lang === 'ar' ? 'إضافة قسم' : 'Add Dept'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {state.departments.map((d) => (
                    <div key={d.id} className="flex items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)]/55 border border-[var(--border-hairline)]">
                      <input
                        type="text"
                        value={d.code}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            departments: prev.departments.map((x) => (x.id === d.id ? { ...x, code: e.target.value } : x)),
                          }))
                        }
                        className="w-16 px-2 py-1.5 rounded-lg text-xs font-mono-tabular bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                      <input
                        type="text"
                        value={lang === 'ar' ? d.name_ar : d.name_en}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            departments: prev.departments.map((x) =>
                              x.id === d.id
                                ? lang === 'ar'
                                  ? { ...x, name_ar: e.target.value }
                                  : { ...x, name_en: e.target.value }
                                : x
                            ),
                          }))
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                      <input
                        type="color"
                        value={d.accent_color}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            departments: prev.departments.map((x) => (x.id === d.id ? { ...x, accent_color: e.target.value } : x)),
                          }))
                        }
                        className="w-8 h-8 rounded bg-transparent cursor-pointer shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePortalState((prev) => ({
                            ...prev,
                            departments: prev.departments.filter((x) => x.id !== d.id),
                          }))
                        }
                        className="p-1.5 rounded text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FACULTY & DOCTORS (Clean Split Workspace) */}
          {activeTab === 'faculty' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-4 surface-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={addNewFaculty}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gold-solid cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إضافة دكتور / أستاذ' : 'Add Faculty Member'}</span>
                  </button>
                </div>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {sortedFaculty.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFacultyId(f.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-start cursor-pointer transition-colors ${
                        activeFaculty?.id === f.id
                          ? 'bg-[var(--gold-400)]/15 border-s-2 border-[var(--gold-400)]'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <img
                        src={f.photo_url}
                        alt=""
                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[var(--border-hairline)]"
                        style={{ objectPosition: `${f.focal_x}% ${f.focal_y}%` }}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] text-[var(--gold-400)] truncate">
                          {lang === 'ar' ? f.academic_title_ar : f.academic_title_en}
                        </div>
                        <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {lang === 'ar' ? f.full_name_ar : f.full_name_en}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {activeFaculty && (
                <div className="xl:col-span-8 surface-panel rounded-2xl p-6">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    <div className="md:col-span-4 space-y-2.5">
                      <div
                        onClick={() => facultyPhotoInputRef.current?.click()}
                        className="group relative aspect-[4/5] rounded-2xl overflow-hidden border border-[var(--border-subtle)] hover:border-[var(--gold-400)] cursor-pointer bg-[#06070B]"
                      >
                        <img
                          src={activeFaculty.photo_url}
                          alt=""
                          className="w-full h-full object-cover"
                          style={{ objectPosition: `${activeFaculty.focal_x}% ${activeFaculty.focal_y}%` }}
                        />
                        <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-4 text-center">
                          <Camera className="w-6 h-6 text-[var(--gold-400)] mb-1.5" />
                          <span className="text-xs font-semibold text-white">
                            {lang === 'ar' ? 'تغيير الصورة' : 'Change Photo'}
                          </span>
                        </div>
                        <input
                          ref={facultyPhotoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={(e) => handleQuickFacultyPhoto(e.target.files?.[0])}
                          className="hidden"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCropTarget({
                            kind: 'faculty',
                            id: activeFaculty.id,
                            url: activeFaculty.photo_url,
                            fx: activeFaculty.focal_x,
                            fy: activeFaculty.focal_y,
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs surface-elevated cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                        <span>{lang === 'ar' ? 'قص وضبط التركيز' : 'Crop & Focal Point'}</span>
                      </button>
                    </div>

                    <div className="md:col-span-8 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activeFaculty.is_dean_highlight}
                            onChange={(e) =>
                              updatePortalState((prev) => ({
                                ...prev,
                                faculty: prev.faculty.map((f) =>
                                  f.id === activeFaculty.id ? { ...f, is_dean_highlight: e.target.checked } : f
                                ),
                              }))
                            }
                            className="accent-[var(--gold-400)]"
                          />
                          <span>{lang === 'ar' ? 'عرض مميز كعميد الكلية' : 'Featured Dean Card'}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const rest = state.faculty.filter((f) => f.id !== activeFaculty.id);
                            updatePortalState((prev) => ({ ...prev, faculty: rest }));
                            if (rest[0]) setSelectedFacultyId(rest[0].id);
                          }}
                          className="text-xs text-red-400 hover:underline cursor-pointer"
                        >
                          {lang === 'ar' ? 'حذف' : 'Delete'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={activeFaculty.full_name_ar}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              faculty: prev.faculty.map((f) =>
                                f.id === activeFaculty.id ? { ...f, full_name_ar: e.target.value } : f
                              ),
                            }))
                          }
                          placeholder="الاسم بالعربي"
                          className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                        />
                        <input
                          type="text"
                          value={activeFaculty.full_name_en}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              faculty: prev.faculty.map((f) =>
                                f.id === activeFaculty.id ? { ...f, full_name_en: e.target.value } : f
                              ),
                            }))
                          }
                          placeholder="English Name"
                          className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                        />
                        <input
                          type="text"
                          value={activeFaculty.academic_title_ar}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              faculty: prev.faculty.map((f) =>
                                f.id === activeFaculty.id ? { ...f, academic_title_ar: e.target.value } : f
                              ),
                            }))
                          }
                          placeholder="اللقب الأكاديمي (عربي)"
                          className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                        />
                        <input
                          type="text"
                          value={activeFaculty.department_ar}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              faculty: prev.faculty.map((f) =>
                                f.id === activeFaculty.id ? { ...f, department_ar: e.target.value } : f
                              ),
                            }))
                          }
                          placeholder="القسم"
                          className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                        />
                      </div>

                      <textarea
                        rows={3}
                        value={lang === 'ar' ? activeFaculty.message_ar : activeFaculty.message_en}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            faculty: prev.faculty.map((f) =>
                              f.id === activeFaculty.id
                                ? lang === 'ar'
                                  ? { ...f, message_ar: e.target.value }
                                  : { ...f, message_en: e.target.value }
                                : f
                            ),
                          }))
                        }
                        placeholder={lang === 'ar' ? 'كلمة الأستاذ أو رسالة الشكر...' : 'Tribute message...'}
                        className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: COUNTDOWN MEMORY SLIDES (Shown on /stage while timer runs) */}
          {activeTab === 'countdown_slides' && (
            <div className="space-y-5">
              <div className="surface-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {lang === 'ar' ? 'سلايدز ذكريات الدفعة أثناء العد التنازلي' : 'Countdown Memory Slideshow (/stage)'}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {lang === 'ar'
                      ? 'هذه الصور تتبدّل تلقائياً بملء الشاشة على شاشة البروجكتور (/stage) أثناء تشغيل العد التنازلي قبل بداية الحفل.'
                      : 'These photos auto-advance fullscreen on the projector (/stage) while the pre-ceremony countdown timer runs.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addNewSlide}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gold-solid cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'إضافة سلايد جديد' : 'Add Slide'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {sortedMemories.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="surface-panel rounded-2xl overflow-hidden border border-[var(--border-hairline)] flex flex-col"
                  >
                    <div className="relative aspect-[16/9] bg-[#06070B] overflow-hidden">
                      <img
                        src={resolveMemoryPhoto(slide.photo_url, idx)}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                      <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-lg bg-black/70 text-[11px] font-mono-tabular text-[var(--gold-300)]">
                          Slide {idx + 1} · {slide.year_label}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveSlide(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg bg-black/70 text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSlide(idx, 1)}
                            disabled={idx === sortedMemories.length - 1}
                            className="p-1.5 rounded-lg bg-black/70 text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updatePortalState((prev) => ({
                                ...prev,
                                memories: prev.memories.filter((m) => m.id !== slide.id),
                              }))
                            }
                            className="p-1.5 rounded-lg bg-black/70 text-red-400 hover:bg-red-500/20 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <label className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-solid text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'رفع صورة السلايد' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => handleSlidePhotoUpload(slide.id, e.target.files?.[0])}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="p-4 space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={slide.year_label}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              memories: prev.memories.map((m) =>
                                m.id === slide.id ? { ...m, year_label: e.target.value } : m
                              ),
                            }))
                          }
                          placeholder="2026"
                          className="px-2.5 py-1.5 rounded-lg text-xs font-mono-tabular bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                        />
                        <input
                          type="text"
                          value={lang === 'ar' ? slide.badge_ar : slide.badge_en}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              memories: prev.memories.map((m) =>
                                m.id === slide.id
                                  ? lang === 'ar'
                                    ? { ...m, badge_ar: e.target.value }
                                    : { ...m, badge_en: e.target.value }
                                  : m
                              ),
                            }))
                          }
                          placeholder={lang === 'ar' ? 'وسم قصير' : 'Short Tag'}
                          className="col-span-2 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                        />
                      </div>

                      <input
                        type="text"
                        value={lang === 'ar' ? slide.title_ar : slide.title_en}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            memories: prev.memories.map((m) =>
                              m.id === slide.id
                                ? lang === 'ar'
                                  ? { ...m, title_ar: e.target.value }
                                  : { ...m, title_en: e.target.value }
                                : m
                            ),
                          }))
                        }
                        placeholder={lang === 'ar' ? 'عنوان السلايد' : 'Slide Title'}
                        className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />

                      <textarea
                        rows={2}
                        value={lang === 'ar' ? slide.story_ar : slide.story_en}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            memories: prev.memories.map((m) =>
                              m.id === slide.id
                                ? lang === 'ar'
                                  ? { ...m, story_ar: e.target.value }
                                  : { ...m, story_en: e.target.value }
                                : m
                            ),
                          }))
                        }
                        placeholder={lang === 'ar' ? 'جملة قصيرة أسفل الصورة...' : 'Short slide caption...'}
                        className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: COMPACT CAREER ERD NODES */}
          {activeTab === 'career_erd' && (
            <div className="surface-panel rounded-2xl p-6 space-y-5">
              <div>
                <h3 className="font-display text-lg font-bold">
                  {lang === 'ar' ? 'عقد مخطط المسارات (ERD / roadmap.sh)' : 'Career ERD Diagram Nodes'}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  {lang === 'ar'
                    ? 'نظرة مختصرة فقط في مشروع 2 — التفصيل الكامل لخرائط المسارات سيكون في مشروع 3.'
                    : 'Compact overview nodes for Project 2—deep roadmaps are reserved for Project 3.'}
                </p>
              </div>

              <div className="space-y-3.5">
                {sortedHorizons.map((h) => (
                  <div
                    key={h.id}
                    className="p-4 rounded-xl bg-[var(--bg-elevated)]/55 border border-[var(--border-hairline)] space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <input
                        type="text"
                        value={lang === 'ar' ? h.title_ar : h.title_en}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            horizons: prev.horizons.map((x) =>
                              x.id === h.id
                                ? lang === 'ar'
                                  ? { ...x, title_ar: e.target.value }
                                  : { ...x, title_en: e.target.value }
                                : x
                            ),
                          }))
                        }
                        className="md:col-span-4 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                      <input
                        type="text"
                        value={lang === 'ar' ? h.subtitle_ar : h.subtitle_en}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            horizons: prev.horizons.map((x) =>
                              x.id === h.id
                                ? lang === 'ar'
                                  ? { ...x, subtitle_ar: e.target.value }
                                  : { ...x, subtitle_en: e.target.value }
                                : x
                            ),
                          }))
                        }
                        className="md:col-span-4 px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                      <div className="md:col-span-4 flex items-center justify-end gap-3">
                        <input
                          type="color"
                          value={h.accent_color}
                          onChange={(e) =>
                            updatePortalState((prev) => ({
                              ...prev,
                              horizons: prev.horizons.map((x) =>
                                x.id === h.id ? { ...x, accent_color: e.target.value } : x
                              ),
                            }))
                          }
                          className="w-8 h-8 rounded bg-transparent cursor-pointer"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={h.is_visible}
                            onChange={(e) =>
                              updatePortalState((prev) => ({
                                ...prev,
                                horizons: prev.horizons.map((x) =>
                                  x.id === h.id ? { ...x, is_visible: e.target.checked } : x
                                ),
                              }))
                            }
                            className="accent-[var(--gold-400)]"
                          />
                          <span>{lang === 'ar' ? 'ظاهر' : 'Show'}</span>
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={lang === 'ar' ? h.description_ar : h.description_en}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            horizons: prev.horizons.map((x) =>
                              x.id === h.id
                                ? lang === 'ar'
                                  ? { ...x, description_ar: e.target.value }
                                  : { ...x, description_en: e.target.value }
                                : x
                            ),
                          }))
                        }
                        placeholder={lang === 'ar' ? 'وصف مختصر من سطر واحد' : 'One-line summary'}
                        className="px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                      <input
                        type="text"
                        value={h.skills.join(', ')}
                        onChange={(e) =>
                          updatePortalState((prev) => ({
                            ...prev,
                            horizons: prev.horizons.map((x) =>
                              x.id === h.id
                                ? { ...x, skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) }
                                : x
                            ),
                          }))
                        }
                        placeholder="SQL, React, Docker..."
                        className="px-3 py-2 rounded-lg text-xs font-mono-tabular bg-[var(--bg-input)] border border-[var(--border-subtle)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: THEME, BIG-SCREEN SIMULATOR, IDENTITY, MOTION & BACKUP */}
          {activeTab === 'design_settings' && (
            <div className="space-y-6">
              {/* 8 Theme Palettes */}
              <div className="surface-panel rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-lg font-bold">
                  {lang === 'ar' ? 'ألوان الموقع وشاشة العرض (8 ثيمات)' : 'Site & Projector Color Palettes'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {THEME_PALETTES.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        setPalette(p.key as PaletteKey);
                        showToast(lang === 'ar' ? `تم تفعيل ثيم ${p.name_ar}` : `Activated ${p.name_en}`);
                      }}
                      className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                        state.settings.active_palette === p.key
                          ? 'border-[var(--gold-400)] bg-[var(--gold-400)]/12'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/50 hover:border-[var(--border-strong)]'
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

              {/* Ceremony Details & Mobile Blocker */}
              <div className="surface-panel rounded-2xl p-6 space-y-5">
                <h3 className="font-display text-lg font-bold">
                  {lang === 'ar' ? 'بيانات الحفل وإعدادات الشاشات' : 'Ceremony Details & Display Settings'}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(
                    [
                      ['brand_mark', lang === 'ar' ? 'شعار الدفعة' : 'Brand Mark'],
                      ['class_year', lang === 'ar' ? 'سنة التخرج' : 'Class Year'],
                      ['university_ar', lang === 'ar' ? 'الجامعة (عربي)' : 'University (AR)'],
                      ['university_en', lang === 'ar' ? 'الجامعة (إنجليزي)' : 'University (EN)'],
                      ['college_ar', lang === 'ar' ? 'الكلية (عربي)' : 'College (AR)'],
                      ['college_en', lang === 'ar' ? 'الكلية (إنجليزي)' : 'College (EN)'],
                      ['ceremony_title_ar', lang === 'ar' ? 'عنوان الحفل (عربي)' : 'Ceremony Title (AR)'],
                      ['ceremony_title_en', lang === 'ar' ? 'عنوان الحفل (إنجليزي)' : 'Ceremony Title (EN)'],
                      ['ceremony_date_ar', lang === 'ar' ? 'التاريخ (عربي)' : 'Date (AR)'],
                      ['venue_ar', lang === 'ar' ? 'المكان / القاعة (عربي)' : 'Venue (AR)'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-[11px] text-[var(--text-muted)] mb-1">{label}</label>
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

                <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-[var(--border-hairline)]">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.settings.mobile_blocker_enabled}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, mobile_blocker_enabled: e.target.checked },
                        }))
                      }
                      className="accent-[var(--gold-400)]"
                    />
                    <span>{lang === 'ar' ? 'قفل شاشات الموبايل أثناء الحفل (<1024px)' : 'Block Mobile Screens (<1024px)'}</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.settings.show_honor_strip}
                      onChange={(e) =>
                        updatePortalState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, show_honor_strip: e.target.checked },
                        }))
                      }
                      className="accent-[var(--gold-400)]"
                    />
                    <span>{lang === 'ar' ? 'إظهار لوحة أوائل الأقسام' : 'Show Top Graduates Strip'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => onNavigateRoute('/mobile-blocked')}
                    className="text-xs underline text-[var(--gold-400)] cursor-pointer"
                  >
                    {lang === 'ar' ? 'معاينة شاشة حظر الموبايل' : 'Preview Mobile Blocker'}
                  </button>
                </div>
              </div>

              {/* Big-Screen 1080p / 4K / Ultrawide Verifier */}
              <div className="surface-panel rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      {lang === 'ar' ? 'اختبار الشاشات الكبيرة (1080p / 4K / Ultrawide)' : 'Big-Screen Display Simulator'}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {lang === 'ar'
                        ? `تحقق من توزيع الـ ${state.graduates.length} طالب على شاشات القاعة والبروجكتور.`
                        : `Verify how all ${state.graduates.length} students scale on 1080p, 4K, and ultrawide displays.`}
                    </p>
                  </div>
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
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">{lang === 'ar' ? 'الأعمدة × الصفوف' : 'Cols × Rows'}</div>
                    <div className="font-mono-tabular text-lg font-bold text-[var(--gold-400)]">
                      {simResult.columns} × {simResult.rows}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">{lang === 'ar' ? 'حجم كل صورة' : 'Tile Size'}</div>
                    <div className="font-mono-tabular text-lg font-bold">
                      {simResult.tileWidth}×{simResult.tileHeight}px
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">{lang === 'ar' ? 'الظاهر مباشرة' : 'Visible'}</div>
                    <div className="font-mono-tabular text-lg font-bold">{simResult.visibleCount}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]">
                    <div className="text-[11px] text-[var(--text-muted)]">{lang === 'ar' ? 'توزيع الصفوف' : 'Rows'}</div>
                    <div className="font-mono-tabular text-xs font-bold mt-1.5">
                      [{simResult.rowDistribution.join(', ')}]
                    </div>
                  </div>
                </div>
              </div>

              {/* GSAP Motion Studio */}
              <AdminMotionStudioTab
                state={state}
                lang={lang}
                isRtl={isRtl}
                onUpdate={updatePortalState}
              />

              {/* Backup & Factory Reset */}
              <div className="surface-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-bold">
                    {lang === 'ar' ? 'النسخ الاحتياطي واسترجاع البيانات' : 'Backup & Reset'}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {lang === 'ar' ? 'حفظ أو استرجاع ملف JSON كامل للموقع بدون إنترنت.' : 'Export or import a full offline JSON backup.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={exportFullSnapshot}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تصدير نسخة JSON' : 'Export JSON'}</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs surface-elevated cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'استيراد JSON' : 'Import JSON'}</span>
                    <input type="file" accept="application/json" onChange={handleImportSnapshotFile} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      await resetPortalState();
                      showToast(lang === 'ar' ? 'تم استرجاع البيانات الافتراضية (23 طالب)' : 'Reset to default 23 students');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border border-red-400/40 text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'استرجاع الافتراضي' : 'Reset Seed'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Photo Crop & Focal Point Modal */}
      {cropTarget && (
        <PhotoCropModal
          open={true}
          initialUrl={cropTarget.url}
          initialFocalX={cropTarget.fx}
          initialFocalY={cropTarget.fy}
          lang={lang}
          onClose={() => setCropTarget(null)}
          onSave={(photoUrl, fx, fy) => {
            if (cropTarget.kind === 'graduate') {
              updateGraduate(cropTarget.id, {
                photo_url: photoUrl,
                gallery_photos: [photoUrl],
                focal_x: fx,
                focal_y: fy,
              });
            } else {
              updatePortalState((prev) => ({
                ...prev,
                faculty: prev.faculty.map((f) =>
                  f.id === cropTarget.id ? { ...f, photo_url: photoUrl, focal_x: fx, focal_y: fy } : f
                ),
              }));
            }
            setCropTarget(null);
            showToast(lang === 'ar' ? 'تم حفظ الصورة ونقطة التركيز' : 'Photo saved');
          }}
        />
      )}
    </div>
  );
};

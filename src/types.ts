export type Lang = 'ar' | 'en';

export type PaletteKey =
  | 'monolith_gold'
  | 'emerald_palace'
  | 'sapphire_starlight'
  | 'velvet_burgundy'
  | 'imperial_plum'
  | 'travertine_bronze'
  | 'obsidian_platinum'
  | 'pearl_ivory';

export type Section2LayoutKey =
  | 'spiral_3d'
  | 'stage_spotlight'
  | 'editorial_split'
  | 'royal_podium'
  | 'timeline_carousel'
  | 'cinematic_grid';

export type StageMode =
  | 'standby'
  | 'countdown'
  | 'spotlight'
  | 'valedictorian'
  | 'mosaic'
  | 'faculty'
  | 'memories'
  | 'paused';

export type AnimationPresetKey =
  | 'monolith_rise'
  | 'curtain_split'
  | 'spiral_helix_3d'
  | 'spotlight_zoom'
  | 'mosaic_cascade'
  | 'editorial_slide'
  | 'champagne_blur_in'
  | 'perspective_flip'
  | 'elastic_bounce'
  | 'hairline_draw'
  | 'stagger_wave'
  | 'velvet_fade'
  | 'horizon_glide'
  | 'royal_scale_pop'
  | 'kinetic_skew'
  | 'gold_shutter_wipe'
  | 'orbit_depth_lift'
  | 'pillar_stagger'
  | 'ceremonial_float'
  | 'none';

export interface ThemePalette {
  key: PaletteKey;
  name_ar: string;
  name_en: string;
  canvas: string;
  surface: string;
  accent: string;
  mode: 'dark' | 'light';
}

export interface SiteSettings {
  brand_mark: string;
  class_year: string;
  active_palette: PaletteKey;
  color_mode: 'dark' | 'light';
  university_ar: string;
  university_en: string;
  college_ar: string;
  college_en: string;
  ceremony_title_ar: string;
  ceremony_title_en: string;
  ceremony_date_ar: string;
  ceremony_date_en: string;
  ceremony_iso_dt: string;
  venue_ar: string;
  venue_en: string;
  dean_name_ar: string;
  dean_name_en: string;
  loader_headline_ar: string;
  loader_headline_en: string;
  hero_badge_ar: string;
  hero_badge_en: string;
  sec1_title_ar: string;
  sec1_title_en: string;
  sec1_sub_ar: string;
  sec1_sub_en: string;
  sec2_title_ar: string;
  sec2_title_en: string;
  sec2_sub_ar: string;
  sec2_sub_en: string;
  program_title_ar: string;
  program_title_en: string;
  program_sub_ar: string;
  program_sub_en: string;
  sec3_title_ar: string;
  sec3_title_en: string;
  sec3_message_ar: string;
  sec3_message_en: string;
  sec4_title_ar: string;
  sec4_title_en: string;
  sec4_sub_ar: string;
  sec4_sub_en: string;
  footer_title_ar: string;
  footer_title_en: string;
  footer_cta_ar: string;
  footer_cta_en: string;
  project3_url: string;
  standby_logo_url: string;
  mobile_blocker_enabled: boolean;
  show_program_strip: boolean;
  show_memories_wall: boolean;
  show_honor_strip: boolean;
  sec2_layout: Section2LayoutKey;
  sec2_bg_color: string;
  sec2_accent_color: string;
  sec2_text_scale: number;
  sec2_visible_photos: number;
  sec2_transition_ms: number;
  mosaic_min_tile_w: number;
  mosaic_min_tile_h: number;
  mosaic_gutter: number;
  mosaic_aspect_ratio: number;
  mosaic_batch_size: number;
}

export interface Department {
  id: number;
  code: string;
  name_ar: string;
  name_en: string;
  head_name_ar: string;
  head_name_en: string;
  accent_color: string;
  display_order: number;
  is_visible: boolean;
}

export interface Graduate {
  id: number;
  display_order: number;
  stage_number: string;
  full_name_ar: string;
  full_name_en: string;
  nickname_ar: string;
  nickname_en: string;
  department_code: string;
  specialization_ar: string;
  specialization_en: string;
  gpa_value: number;
  gpa_honors_ar: string;
  gpa_honors_en: string;
  project_title_ar: string;
  project_title_en: string;
  project_summary_ar: string;
  project_summary_en: string;
  tech_stack: string[];
  quote_ar: string;
  quote_en: string;
  dedication_ar: string;
  dedication_en: string;
  achievements: string[];
  custom_fields: Record<string, string>;
  photo_url: string;
  focal_x: number;
  focal_y: number;
  gallery_photos: string[];
  is_valedictorian: boolean;
  is_featured: boolean;
  is_visible: boolean;
  is_demo: boolean;
}

export type Section2BlockType =
  | 'hero_portrait'
  | 'identity_header'
  | 'department_ribbon'
  | 'specialization_gpa'
  | 'graduation_project'
  | 'tech_stack_chips'
  | 'favorite_quote'
  | 'achievement_badges'
  | 'mentor_dedication'
  | 'custom_field_block'
  | 'custom_field_grid'
  | 'custom_text_block';

export interface Section2Block {
  id: number;
  block_key: string;
  block_type: Section2BlockType;
  title_ar: string;
  title_en: string;
  display_order: number;
  is_visible: boolean;
  animation_preset: AnimationPresetKey;
  span_cols: number;
  field_key?: string;
  field_type?: 'text' | 'badge' | 'url' | 'paragraph';
  config: Record<string, unknown>;
}

export interface Section2CustomField {
  id: number;
  field_key: string;
  label_ar: string;
  label_en: string;
  field_type: 'text' | 'badge' | 'url' | 'paragraph';
  display_order: number;
  is_visible: boolean;
}

export interface FacultyMember {
  id: number;
  display_order: number;
  full_name_ar: string;
  full_name_en: string;
  academic_title_ar: string;
  academic_title_en: string;
  department_ar: string;
  department_en: string;
  role_ar: string;
  role_en: string;
  message_ar: string;
  message_en: string;
  photo_url: string;
  focal_x: number;
  focal_y: number;
  is_dean_highlight: boolean;
  is_featured: boolean;
  is_visible: boolean;
  is_demo: boolean;
}

export interface CareerHorizon {
  id: number;
  display_order: number;
  slug: string;
  icon_key: string;
  title_ar: string;
  title_en: string;
  subtitle_ar: string;
  subtitle_en: string;
  description_ar: string;
  description_en: string;
  market_outlook_ar: string;
  market_outlook_en: string;
  skills: string[];
  certifications: string[];
  roadmap_steps: string[];
  cta_label_ar: string;
  cta_label_en: string;
  cta_url: string;
  accent_color: string;
  is_visible: boolean;
  is_demo: boolean;
}

export interface CeremonyTimelineItem {
  id: number;
  display_order: number;
  time_slot: string;
  duration_mins: number;
  title_ar: string;
  title_en: string;
  speaker_ar: string;
  speaker_en: string;
  description_ar: string;
  description_en: string;
  stage_mode_hint: StageMode;
  status: 'completed' | 'active' | 'upcoming';
  is_visible: boolean;
}

export interface ClassMemory {
  id: number;
  display_order: number;
  year_label: string;
  badge_ar: string;
  badge_en: string;
  title_ar: string;
  title_en: string;
  story_ar: string;
  story_en: string;
  photo_url: string;
  accent_color: string;
  is_visible: boolean;
}

export interface StageScene {
  id: number;
  scene_key: string;
  name_ar: string;
  name_en: string;
  target_mode: StageMode;
  entrance_effect: AnimationPresetKey;
  banner_ar: string;
  banner_en: string;
  ticker_ar: string;
  ticker_en: string;
  gold_particles: boolean;
  display_order: number;
}

export interface AnimationPreset {
  key: AnimationPresetKey;
  name_ar: string;
  name_en: string;
  category: string;
  default_easing: string;
}

export interface AnimationZoneConfig {
  section_key: string;
  label_ar: string;
  label_en: string;
  preset_key: AnimationPresetKey;
  duration_ms: number;
  stagger_ms: number;
  delay_ms: number;
  intensity: number;
  item_count: number;
  easing: string;
  enabled: boolean;
}

export interface StageLiveState {
  mode: StageMode;
  active_graduate_id: number;
  active_order_index: number;
  reveal_step: 1 | 2 | 3;
  entrance_effect: AnimationPresetKey;
  banner_text_ar: string;
  banner_text_en: string;
  ticker_text_ar: string;
  ticker_text_en: string;
  show_ticker: boolean;
  show_standby_logo: boolean;
  particles_enabled: boolean;
  celebration_burst_seq: number;
  countdown_minutes: number;
  countdown_running: boolean;
  countdown_started_at: number | null;
  palette_override: PaletteKey | '';
  revision: number;
  updated_at: number;
}

export interface UploadedMediaItem {
  id: string;
  name: string;
  url: string;
  uploaded_at: string;
  size_kb: number;
}

export interface PortalState {
  schemaVersion?: number;
  settings: SiteSettings;
  departments: Department[];
  graduates: Graduate[];
  section2Blocks: Section2Block[];
  section2Fields: Section2CustomField[];
  faculty: FacultyMember[];
  horizons: CareerHorizon[];
  timeline: CeremonyTimelineItem[];
  memories: ClassMemory[];
  scenes: StageScene[];
  animations: AnimationZoneConfig[];
  stageLive: StageLiveState;
  mediaLibrary: UploadedMediaItem[];
}

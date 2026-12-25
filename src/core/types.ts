import type { AppLanguage } from "../i18n/types";

export type DifficultyTier = "basic" | "advanced" | "expert";

export interface TierMetadata {
  tier: DifficultyTier;
  label_zh: string;
  short_label_zh: string;
  subtitle_zh: string;
  is_available: boolean;
  exercise_count: number;
  planned_count: number;
}

export interface LinkedMusicTrack {
  id: string;
  title: string;
  source_type: "builtin" | "android_uri" | "web_blob" | "external";
  uri_or_key: string;
}

export type BodyPart = "lower_body" | "upper_body" | "core_balance";

export type ExerciseKind =
  | "bilateral_reps"
  | "unilateral_reps"
  | "alternating_reps"
  | "isometric_hold";

export type JointArea = "knee" | "lower_back" | "shoulder" | "ankle" | "wrist";

export type RpeFeeling = "easy" | "just_right" | "hard";

export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type DayMode =
  | "standard_sets"
  | "circuit"
  | "active_recovery"
  | "full_rest";

export type FontScale = "normal" | "large" | "xlarge";

export interface Exercise {
  id: string;
  order_no: number;
  tier: DifficultyTier;
  body_part: BodyPart;
  body_part_label_zh: string;
  name_zh: string;
  name_en: string;
  kind: ExerciseKind;
  image_path: string;
  equipment_zh: string;
  benefit_zh: string;
  instructions_zh: string;
  breathing_cue_zh: string;
  safety_tip_zh: string;
  rep_tempo_sec: number;
  peak_hold_sec: number;
  joint_load_areas: JointArea[];
  upgrade_to_id: string | null;
  downgrade_to_id: string | null;
}

export interface RoutineStep {
  id: string;
  title_zh: string;
  description_zh: string;
  duration_sec: number;
  breathing_cue_zh: string;
  equipment_zh: string;
  image_path?: string;
}

export interface ScheduleItemTemplate {
  exercise_id: string;
  default_sets: number;
  target_reps: number | null;
  target_seconds: number | null;
  note_zh: string;
}

export interface DayScheduleTemplate {
  tier: DifficultyTier;
  day: DayOfWeek;
  day_label_zh: string;
  theme_zh: string;
  mode: DayMode;
  summary_zh: string;
  rest_between_sets_sec: number;
  circuit_rounds: number;
  rest_between_rounds_sec: number;
  items: ScheduleItemTemplate[];
  recovery_guide_zh: string | null;
}

export interface JointFeedback {
  id: string;
  date_iso: string;
  area: JointArea;
  severity: number;
  exercise_id: string | null;
  note: string;
}

export interface BuildDayPlanRequest {
  tier: DifficultyTier;
  day: DayOfWeek;
  quick_mode: boolean;
  onboarding_two_week_mode: boolean;
  exercise_overrides: Record<string, string>;
  recent_joint_feedback: JointFeedback[];
  today_iso?: string;
}

export interface PlannedExerciseItem {
  original_exercise_id: string;
  active_exercise_id: string;
  exercise: Exercise;
  sets: number;
  target_reps: number | null;
  target_seconds: number | null;
  note_zh: string;
  is_downgraded: boolean;
  is_upgraded: boolean;
  can_downgrade: boolean;
  can_upgrade: boolean;
  joint_protection_suggested_id: string | null;
  joint_protection_reason_zh: string | null;
}

export interface JointProtectionSuggestion {
  affected_area: JointArea;
  area_label_zh: string;
  original_exercise_id: string;
  original_name_zh: string;
  suggested_exercise_id: string;
  suggested_name_zh: string;
}

export interface DayPlan {
  tier: DifficultyTier;
  day: DayOfWeek;
  day_label_zh: string;
  theme_zh: string;
  mode: DayMode;
  quick_mode: boolean;
  onboarding_two_week_mode: boolean;
  estimated_minutes: number;
  required_equipment: string[];
  rest_between_sets_sec: number;
  circuit_rounds: number;
  rest_between_rounds_sec: number;
  items: PlannedExerciseItem[];
  warmup_steps: RoutineStep[];
  cooldown_steps: RoutineStep[];
  recovery_guide_zh: string | null;
  joint_suggestions: JointProtectionSuggestion[];
  is_coming_soon: boolean;
  coming_soon_slots: string[];
}

export type WorkoutPhase = "warmup" | "main" | "cooldown";

export type WorkoutStepType =
  | "warmup"
  | "exercise_rep"
  | "exercise_hold"
  | "side_switch"
  | "rest"
  | "cooldown";

export interface WorkoutStep {
  step_id: string;
  phase: WorkoutPhase;
  step_type: WorkoutStepType;
  exercise_id: string | null;
  routine_id: string | null;
  title_zh: string;
  subtitle_zh: string;
  image_path: string | null;
  equipment_zh: string | null;
  side_label: string | null;
  kind: ExerciseKind | null;
  target_reps: number | null;
  target_seconds: number;
  rep_tempo_sec: number | null;
  peak_hold_sec: number | null;
  set_index: number | null;
  total_sets: number | null;
  round_index: number | null;
  total_rounds: number | null;
  next_preview_title: string | null;
  next_preview_image: string | null;
  next_preview_equipment: string | null;
  instructions_zh: string;
  breathing_cue_zh: string;
  safety_tip_zh: string;
  is_downgraded: boolean;
  downgrade_to_id: string | null;
}

export interface CompletedExerciseLog {
  exercise_id: string;
  name_zh: string;
  completed_sets: number;
  was_downgraded: boolean;
  was_skipped: boolean;
}

export interface WorkoutLog {
  id: string;
  date_iso: string;
  completed_at: string;
  tier: DifficultyTier;
  day_of_week: DayOfWeek;
  theme_zh: string;
  quick_mode: boolean;
  duration_sec: number;
  rpe: RpeFeeling;
  song_title: string;
  notes: string;
  completed_exercises: CompletedExerciseLog[];
  downgraded_exercise_ids: string[];
  rest_checklist: string[];
  user_nickname?: string;
}

export interface UserPreferences {
  tier: DifficultyTier;
  onboarding_two_week_mode: boolean;
  font_scale: FontScale;
  voice_enabled: boolean;
  voice_rate: number;
  metronome_enabled: boolean;
  favorite_songs: string[];
  linked_tracks: LinkedMusicTrack[];
  active_music_id: string | null;
  language: AppLanguage;
  user_nickname?: string;
  custom_day_map?: Partial<Record<DayOfWeek, DayOfWeek>> | null;
}

export interface BackupEnvelope {
  schema_version: number;
  app_name: string;
  exported_at: string;
  preferences: UserPreferences;
  workout_logs: WorkoutLog[];
  joint_feedback: JointFeedback[];
}

export interface SongStat {
  title: string;
  count: number;
}

export interface JointAlertSummary {
  area: JointArea;
  area_label_zh: string;
  last_reported_date: string;
  count_last_14_days: number;
}

export interface UpgradeRecommendation {
  should_suggest: boolean;
  title_zh: string;
  reason_zh: string;
}

export interface ProgressStats {
  total_sessions: number;
  total_minutes: number;
  this_week_sessions: number;
  consecutive_active_weeks: number;
  top_songs: SongStat[];
  recent_joint_alerts: JointAlertSummary[];
  upgrade_recommendation: UpgradeRecommendation | null;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  tier: "basic",
  onboarding_two_week_mode: true,
  font_scale: "normal",
  voice_enabled: true,
  voice_rate: 0.95,
  metronome_enabled: true,
  favorite_songs: [],
  linked_tracks: [],
  active_music_id: "builtin_standing_tall",
  language: "zh-TW",
  user_nickname: "",
  custom_day_map: null,
};

export const JOINT_AREA_OPTIONS: { value: JointArea; label: string }[] = [
  { value: "knee", label: "膝蓋" },
  { value: "lower_back", label: "腰背" },
  { value: "shoulder", label: "肩膀" },
  { value: "ankle", label: "腳踝" },
  { value: "wrist", label: "手腕" },
];

export const DAY_OF_WEEK_ORDER: { value: DayOfWeek; label: string; short: string }[] = [
  { value: "mon", label: "週一", short: "一" },
  { value: "tue", label: "週二", short: "二" },
  { value: "wed", label: "週三", short: "三" },
  { value: "thu", label: "週四", short: "四" },
  { value: "fri", label: "週五", short: "五" },
  { value: "sat", label: "週六", short: "六" },
  { value: "sun", label: "週日", short: "日" },
];

export function getTodayDayOfWeek(date = new Date()): DayOfWeek {
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  const map: DayOfWeek[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return map[jsDay];
}

export function formatLocalDateIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

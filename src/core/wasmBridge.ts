import init, {
  build_day_plan_json,
  compile_workout_steps_json,
  compute_progress_stats_json,
  create_backup_json,
  get_all_exercises_json,
  get_tiers_metadata_json,
  get_weekly_overview_json,
  validate_backup_json_with_today,
} from "../wasm-pkg/workout_wasm";
import {
  formatLocalDateIso,
  type BackupEnvelope,
  BuildDayPlanRequest,
  DayPlan,
  DayScheduleTemplate,
  DifficultyTier,
  Exercise,
  JointFeedback,
  ProgressStats,
  TierMetadata,
  WorkoutLog,
  WorkoutStep,
} from "./types";

let initPromise: Promise<void> | null = null;

/** 單例初始化 Rust WASM 核心引擎 */
export async function ensureWasmReady(): Promise<void> {
  if (!initPromise) {
    initPromise = init().then(() => undefined);
  }
  return initPromise;
}

export async function fetchAllExercises(): Promise<Exercise[]> {
  await ensureWasmReady();
  return JSON.parse(get_all_exercises_json()) as Exercise[];
}

export async function fetchTiersMetadata(): Promise<TierMetadata[]> {
  await ensureWasmReady();
  return JSON.parse(get_tiers_metadata_json()) as TierMetadata[];
}

export async function fetchWeeklyOverview(
  tier: DifficultyTier
): Promise<DayScheduleTemplate[]> {
  await ensureWasmReady();
  return JSON.parse(get_weekly_overview_json(tier)) as DayScheduleTemplate[];
}

export async function buildDayPlan(
  request: BuildDayPlanRequest
): Promise<DayPlan> {
  await ensureWasmReady();
  const json = build_day_plan_json(JSON.stringify(request));
  return JSON.parse(json) as DayPlan;
}

export async function compileWorkoutSteps(
  plan: DayPlan
): Promise<WorkoutStep[]> {
  await ensureWasmReady();
  const json = compile_workout_steps_json(JSON.stringify(plan));
  return JSON.parse(json) as WorkoutStep[];
}

export async function computeProgressStats(
  logs: WorkoutLog[],
  jointFeedback: JointFeedback[],
  todayIso: string
): Promise<ProgressStats> {
  await ensureWasmReady();
  const json = compute_progress_stats_json(
    JSON.stringify(logs),
    JSON.stringify(jointFeedback),
    todayIso
  );
  return JSON.parse(json) as ProgressStats;
}

export async function serializeBackupWithCore(
  envelope: BackupEnvelope
): Promise<string> {
  await ensureWasmReady();
  return create_backup_json(JSON.stringify(envelope));
}

export async function validateBackupWithCore(
  rawJson: string,
  todayIso?: string
): Promise<BackupEnvelope> {
  await ensureWasmReady();
  return JSON.parse(
    validate_backup_json_with_today(rawJson, todayIso ?? formatLocalDateIso())
  ) as BackupEnvelope;
}

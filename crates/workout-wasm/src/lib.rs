use serde::Deserialize;
use wasm_bindgen::prelude::*;
use workout_core::{
    all_exercises, all_tiers_metadata, build_day_plan, compile_workout_steps,
    compute_progress_stats, create_backup_json as core_create_backup, filter_recent_joint_feedback,
    validate_backup_json as core_validate_backup,
    validate_backup_json_with_today as core_validate_backup_with_today,
    weekly_templates, BackupEnvelope,
    BuildDayPlanRequest, DayPlan, DifficultyTier, JointFeedback, WorkoutLog,
};

/// 取得全部 20 項動作 JSON
#[wasm_bindgen]
pub fn get_all_exercises_json() -> Result<String, JsValue> {
    serde_json::to_string(&all_exercises()).map_err(|e| JsValue::from_str(&e.to_string()))
}

/// 取得全階段詮釋資料 JSON（含基礎、進階與高階預留版）
#[wasm_bindgen]
pub fn get_tiers_metadata_json() -> Result<String, JsValue> {
    serde_json::to_string(&all_tiers_metadata()).map_err(|e| JsValue::from_str(&e.to_string()))
}

/// 取得指定難度之一週課表總覽 JSON（tier: "basic" | "advanced" | "expert"）
#[wasm_bindgen]
pub fn get_weekly_overview_json(tier_str: &str) -> Result<String, JsValue> {
    let tier = match tier_str {
        "advanced" => DifficultyTier::Advanced,
        "expert" => DifficultyTier::Expert,
        _ => DifficultyTier::Basic,
    };
    serde_json::to_string(&weekly_templates(tier)).map_err(|e| JsValue::from_str(&e.to_string()))
}

#[derive(Deserialize)]
struct DayPlanInputWithDate {
    #[serde(flatten)]
    request: BuildDayPlanRequest,
    #[serde(default)]
    today_iso: Option<String>,
}

/// 建立當日課表計畫（自動篩選近 14 天關節不適）
#[wasm_bindgen]
pub fn build_day_plan_json(request_json: &str) -> Result<String, JsValue> {
    let mut input: DayPlanInputWithDate =
        serde_json::from_str(request_json).map_err(|e| JsValue::from_str(&e.to_string()))?;

    if let Some(today) = &input.today_iso {
        input.request.recent_joint_feedback =
            filter_recent_joint_feedback(&input.request.recent_joint_feedback, today, 14);
    }

    let plan = build_day_plan(&input.request);
    serde_json::to_string(&plan).map_err(|e| JsValue::from_str(&e.to_string()))
}

/// 將 DayPlan 編譯為線性跟練步驟序列
#[wasm_bindgen]
pub fn compile_workout_steps_json(plan_json: &str) -> Result<String, JsValue> {
    let plan: DayPlan =
        serde_json::from_str(plan_json).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let steps = compile_workout_steps(&plan);
    serde_json::to_string(&steps).map_err(|e| JsValue::from_str(&e.to_string()))
}

/// 計算使用者進度統計、連續達標週數與進階建議
#[wasm_bindgen]
pub fn compute_progress_stats_json(
    logs_json: &str,
    joint_json: &str,
    today_iso: &str,
) -> Result<String, JsValue> {
    let logs: Vec<WorkoutLog> =
        serde_json::from_str(logs_json).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let joints: Vec<JointFeedback> =
        serde_json::from_str(joint_json).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let stats = compute_progress_stats(&logs, &joints, today_iso);
    serde_json::to_string(&stats).map_err(|e| JsValue::from_str(&e.to_string()))
}

/// 封裝並產生強型別版本化備份 JSON
#[wasm_bindgen]
pub fn create_backup_json(payload_json: &str) -> Result<String, JsValue> {
    let envelope: BackupEnvelope =
        serde_json::from_str(payload_json).map_err(|e| JsValue::from_str(&e.to_string()))?;
    core_create_backup(envelope).map_err(|e| JsValue::from_str(&e))
}

/// 校驗匯入之備份 JSON 並回傳標準化後內容
#[wasm_bindgen]
pub fn validate_backup_json(backup_str: &str) -> Result<String, JsValue> {
    let envelope = core_validate_backup(backup_str).map_err(|e| JsValue::from_str(&e))?;
    serde_json::to_string(&envelope).map_err(|e| JsValue::from_str(&e.to_string()))
}

/// 依裝置當日日期（YYYY-MM-DD）嚴格校驗匯入之備份 JSON，阻擋偽造未來 exported_at
#[wasm_bindgen]
pub fn validate_backup_json_with_today(
    backup_str: &str,
    today_iso: &str,
) -> Result<String, JsValue> {
    let today_opt = if today_iso.trim().is_empty() {
        None
    } else {
        Some(today_iso.trim())
    };
    let envelope = core_validate_backup_with_today(backup_str, today_opt)
        .map_err(|e| JsValue::from_str(&e))?;
    serde_json::to_string(&envelope).map_err(|e| JsValue::from_str(&e.to_string()))
}

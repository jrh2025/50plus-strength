use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// 訓練難度階段（預留第三階 Expert 高階版 10 組動作）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DifficultyTier {
    Basic,
    Advanced,
    Expert,
}

/// 訓練階段詮釋資料（用於前端顯示三階路線與高階版預留狀態）
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TierMetadata {
    pub tier: DifficultyTier,
    pub label_zh: String,
    pub short_label_zh: String,
    pub subtitle_zh: String,
    pub is_available: bool,
    pub exercise_count: u8,
    pub planned_count: u8,
}

/// 連結的手機本機或外部運動音樂項目
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LinkedMusicTrack {
    pub id: String,
    pub title: String,
    /// "android_uri" | "web_blob" | "external"
    pub source_type: String,
    pub uri_or_key: String,
}

/// 訓練部位分類
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BodyPart {
    LowerBody,
    UpperBody,
    CoreBalance,
}

/// 動作計數與執行型態
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ExerciseKind {
    /// 雙邊同步次數（例如：椅子坐站、靠牆伏地挺身）
    BilateralReps,
    /// 單邊次數：先左邊做完 N 次、換右邊 N 次才算 1 組（例如：側抬腿、單腳臀橋）
    UnilateralReps,
    /// 左右交替次數（例如：鳥狗式、死蟲式、後跨/側弓箭步、慢速登山者）
    AlternatingReps,
    /// 靜態維持計時（例如：微蹲靜止、標準棒式）
    IsometricHold,
}

/// 關節部位分類（用於關節不適回饋與自動降階保護）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum JointArea {
    Knee,
    LowerBack,
    Shoulder,
    Ankle,
    Wrist,
}

/// 課後體感強度 (RPE)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RpeFeeling {
    Easy,
    JustRight,
    Hard,
}

/// 星期一至週日
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DayOfWeek {
    Mon,
    Tue,
    Wed,
    Thu,
    Fri,
    Sat,
    Sun,
}

/// 每日訓練模式
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DayMode {
    /// 分組式（每個動作做完指定組數再換下一個）
    StandardSets,
    /// 循環式（依序做完各動作 1 組算 1 輪）
    Circuit,
    /// 動態／主動恢復日
    ActiveRecovery,
    /// 完全休息日
    FullRest,
}

/// 動作主檔
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Exercise {
    pub id: String,
    pub order_no: u8,
    pub tier: DifficultyTier,
    pub body_part: BodyPart,
    pub body_part_label_zh: String,
    pub name_zh: String,
    pub name_en: String,
    pub kind: ExerciseKind,
    pub image_path: String,
    pub equipment_zh: String,
    pub benefit_zh: String,
    pub instructions_zh: String,
    pub breathing_cue_zh: String,
    pub safety_tip_zh: String,
    /// 每一下動作節奏建議總秒數（含下放與推起）
    pub rep_tempo_sec: u16,
    /// 頂點停留秒數（例如踮腳尖 1 秒、W 字背肌 2 秒）
    pub peak_hold_sec: u16,
    /// 主要負荷關節（供關節不適自動保護比對）
    pub joint_load_areas: Vec<JointArea>,
    /// 對應升級版動作 ID（基礎版填寫）
    pub upgrade_to_id: Option<String>,
    /// 對應降階版動作 ID（進階版填寫）
    pub downgrade_to_id: Option<String>,
}

/// 暖身或緩和伸展步驟
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RoutineStep {
    pub id: String,
    pub title_zh: String,
    pub description_zh: String,
    pub duration_sec: u16,
    pub breathing_cue_zh: String,
    pub equipment_zh: String,
    #[serde(default)]
    pub image_path: String,
}

/// 每日課表中的單一動作項目定義
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ScheduleItemTemplate {
    pub exercise_id: String,
    pub default_sets: u8,
    pub target_reps: Option<u8>,
    pub target_seconds: Option<u16>,
    pub note_zh: String,
}

/// 週課表單日模板
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DayScheduleTemplate {
    pub tier: DifficultyTier,
    pub day: DayOfWeek,
    pub day_label_zh: String,
    pub theme_zh: String,
    pub mode: DayMode,
    pub summary_zh: String,
    pub rest_between_sets_sec: u16,
    pub circuit_rounds: u8,
    pub rest_between_rounds_sec: u16,
    pub items: Vec<ScheduleItemTemplate>,
    pub recovery_guide_zh: Option<String>,
}

/// 前端請求建立當日課表計畫的參數
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BuildDayPlanRequest {
    pub tier: DifficultyTier,
    pub day: DayOfWeek,
    pub quick_mode: bool,
    pub onboarding_two_week_mode: bool,
    /// 使用者手動升／降階覆蓋：key 為原課表 exercise_id，value 為替換後 exercise_id
    #[serde(default)]
    pub exercise_overrides: HashMap<String, String>,
    /// 近 14 天關節不適紀錄，用於自動產生保護建議
    #[serde(default)]
    pub recent_joint_feedback: Vec<JointFeedback>,
}

/// 經引擎計算後的當日訓練項目（已套用適應期／快速版／手動替換）
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlannedExerciseItem {
    pub original_exercise_id: String,
    pub active_exercise_id: String,
    pub exercise: Exercise,
    pub sets: u8,
    pub target_reps: Option<u8>,
    pub target_seconds: Option<u16>,
    pub note_zh: String,
    pub is_downgraded: bool,
    pub is_upgraded: bool,
    pub can_downgrade: bool,
    pub can_upgrade: bool,
    /// 若受近期關節不適影響，建議改做的基礎保護動作 ID
    pub joint_protection_suggested_id: Option<String>,
    pub joint_protection_reason_zh: Option<String>,
}

/// 關節保護建議項目
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct JointProtectionSuggestion {
    pub affected_area: JointArea,
    pub area_label_zh: String,
    pub original_exercise_id: String,
    pub original_name_zh: String,
    pub suggested_exercise_id: String,
    pub suggested_name_zh: String,
}

/// 當日完整可執行計畫
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DayPlan {
    pub tier: DifficultyTier,
    pub day: DayOfWeek,
    pub day_label_zh: String,
    pub theme_zh: String,
    pub mode: DayMode,
    pub quick_mode: bool,
    pub onboarding_two_week_mode: bool,
    pub estimated_minutes: u16,
    pub required_equipment: Vec<String>,
    pub rest_between_sets_sec: u16,
    pub circuit_rounds: u8,
    pub rest_between_rounds_sec: u16,
    pub items: Vec<PlannedExerciseItem>,
    pub warmup_steps: Vec<RoutineStep>,
    pub cooldown_steps: Vec<RoutineStep>,
    pub recovery_guide_zh: Option<String>,
    pub joint_suggestions: Vec<JointProtectionSuggestion>,
    /// 高階版（預留）是否處於即將推出狀態
    #[serde(default)]
    pub is_coming_soon: bool,
    /// 高階版 10 組動作預留插槽摘要
    #[serde(default)]
    pub coming_soon_slots: Vec<String>,
}

/// 跟練播放器的階段分類
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum WorkoutPhase {
    Warmup,
    Main,
    Cooldown,
}

/// 跟練步驟類型
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum WorkoutStepType {
    Warmup,
    ExerciseRep,
    ExerciseHold,
    SideSwitch,
    Rest,
    Cooldown,
}

/// 線性可執行的跟練步驟
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct WorkoutStep {
    pub step_id: String,
    pub phase: WorkoutPhase,
    pub step_type: WorkoutStepType,
    pub exercise_id: Option<String>,
    #[serde(default)]
    pub routine_id: Option<String>,
    pub title_zh: String,
    pub subtitle_zh: String,
    pub image_path: Option<String>,
    pub equipment_zh: Option<String>,
    pub side_label: Option<String>,
    pub kind: Option<ExerciseKind>,
    pub target_reps: Option<u8>,
    pub target_seconds: u16,
    pub rep_tempo_sec: Option<u16>,
    pub peak_hold_sec: Option<u16>,
    pub set_index: Option<u8>,
    pub total_sets: Option<u8>,
    pub round_index: Option<u8>,
    pub total_rounds: Option<u8>,
    pub next_preview_title: Option<String>,
    pub next_preview_image: Option<String>,
    pub next_preview_equipment: Option<String>,
    pub instructions_zh: String,
    pub breathing_cue_zh: String,
    pub safety_tip_zh: String,
    pub is_downgraded: bool,
    pub downgrade_to_id: Option<String>,
}

/// 完成單一動作的紀錄明細
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CompletedExerciseLog {
    pub exercise_id: String,
    pub name_zh: String,
    pub completed_sets: u8,
    pub was_downgraded: bool,
    pub was_skipped: bool,
}

/// 單次訓練完成紀錄
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct WorkoutLog {
    pub id: String,
    /// YYYY-MM-DD
    pub date_iso: String,
    /// RFC3339 或 ISO 時間字串
    pub completed_at: String,
    pub tier: DifficultyTier,
    pub day_of_week: DayOfWeek,
    pub theme_zh: String,
    pub quick_mode: bool,
    pub duration_sec: u32,
    pub rpe: RpeFeeling,
    #[serde(default)]
    pub song_title: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub completed_exercises: Vec<CompletedExerciseLog>,
    #[serde(default)]
    pub downgraded_exercise_ids: Vec<String>,
    #[serde(default)]
    pub rest_checklist: Vec<String>,
    #[serde(default)]
    pub user_nickname: String,
}

/// 關節不適回饋紀錄
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct JointFeedback {
    pub id: String,
    /// YYYY-MM-DD
    pub date_iso: String,
    pub area: JointArea,
    /// 1 = 輕微痠緊, 2 = 明顯不適
    pub severity: u8,
    pub exercise_id: Option<String>,
    #[serde(default)]
    pub note: String,
}

/// 樂齡字體倍率
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FontScale {
    Normal,
    Large,
    Xlarge,
}

fn default_language() -> String {
    "zh-TW".to_string()
}

/// 使用者偏好設定
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct UserPreferences {
    pub tier: DifficultyTier,
    pub onboarding_two_week_mode: bool,
    pub font_scale: FontScale,
    pub voice_enabled: bool,
    /// 語速：0.85（慢）、1.0（標準）、1.15（稍快）
    pub voice_rate: f32,
    pub metronome_enabled: bool,
    #[serde(default)]
    pub favorite_songs: Vec<String>,
    #[serde(default)]
    pub linked_tracks: Vec<LinkedMusicTrack>,
    #[serde(default)]
    pub active_music_id: Option<String>,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default)]
    pub user_nickname: String,
    #[serde(default)]
    pub custom_day_map: Option<HashMap<DayOfWeek, DayOfWeek>>,
}

impl Default for UserPreferences {
    fn default() -> Self {
        Self {
            tier: DifficultyTier::Basic,
            onboarding_two_week_mode: true,
            font_scale: FontScale::Normal,
            voice_enabled: true,
            voice_rate: 0.95,
            metronome_enabled: true,
            favorite_songs: vec![],
            linked_tracks: vec![],
            active_music_id: Some("builtin_standing_tall".to_string()),
            language: default_language(),
            user_nickname: String::new(),
            custom_day_map: None,
        }
    }
}

/// 強型別版本化備份外殼
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BackupEnvelope {
    pub schema_version: u32,
    pub app_name: String,
    pub exported_at: String,
    pub preferences: UserPreferences,
    pub workout_logs: Vec<WorkoutLog>,
    pub joint_feedback: Vec<JointFeedback>,
}

/// 歌曲統計項目
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SongStat {
    pub title: String,
    pub count: u32,
}

/// 近期關節提醒摘要
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct JointAlertSummary {
    pub area: JointArea,
    pub area_label_zh: String,
    pub last_reported_date: String,
    pub count_last_14_days: u32,
}

/// 進階挑戰推薦
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct UpgradeRecommendation {
    pub should_suggest: bool,
    pub title_zh: String,
    pub reason_zh: String,
}

/// 進度分析總覽
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProgressStats {
    pub total_sessions: u32,
    pub total_minutes: u32,
    pub this_week_sessions: u32,
    pub consecutive_active_weeks: u32,
    pub top_songs: Vec<SongStat>,
    pub recent_joint_alerts: Vec<JointAlertSummary>,
    pub upgrade_recommendation: Option<UpgradeRecommendation>,
}

pub fn joint_area_label_zh(area: JointArea) -> &'static str {
    match area {
        JointArea::Knee => "膝蓋",
        JointArea::LowerBack => "腰背",
        JointArea::Shoulder => "肩膀",
        JointArea::Ankle => "腳踝",
        JointArea::Wrist => "手腕",
    }
}

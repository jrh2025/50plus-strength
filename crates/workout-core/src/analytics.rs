use std::collections::{BTreeMap, HashMap};

use crate::models::{
    joint_area_label_zh, BackupEnvelope, DifficultyTier, JointAlertSummary, JointArea,
    JointFeedback, ProgressStats, RpeFeeling, SongStat, UpgradeRecommendation, WorkoutLog,
};
use crate::planner::{iso_week_index, parse_iso_date_to_days};

pub const CURRENT_BACKUP_SCHEMA_VERSION: u32 = 1;

/// 計算使用者的進度總覽、溫和連續達標週數、運動金曲排行與進階建議
pub fn compute_progress_stats(
    logs: &[WorkoutLog],
    joint_feedback: &[JointFeedback],
    today_iso: &str,
) -> ProgressStats {
    let total_sessions = logs.len() as u32;
    let total_minutes: u32 = logs
        .iter()
        .map(|l| (l.duration_sec / 60).max(if l.duration_sec > 0 { 1 } else { 0 }))
        .sum();

    let today_days = parse_iso_date_to_days(today_iso).unwrap_or(0);
    let current_week = iso_week_index(today_days);

    // 依週索引統計每週完成次數
    let mut sessions_by_week: BTreeMap<i64, u32> = BTreeMap::new();
    for log in logs {
        if let Some(d) = parse_iso_date_to_days(&log.date_iso) {
            let w = iso_week_index(d);
            *sessions_by_week.entry(w).or_insert(0) += 1;
        }
    }

    let this_week_sessions = sessions_by_week.get(&current_week).copied().unwrap_or(0);

    // 溫和連續達標週數：每週完成 >= 2 次即算達標；若本週尚未達標，從上週開始往回算以免造成焦慮
    let mut consecutive_active_weeks = 0u32;
    let mut check_week = if this_week_sessions >= 2 {
        current_week
    } else {
        current_week - 1
    };
    while sessions_by_week.get(&check_week).copied().unwrap_or(0) >= 2 {
        consecutive_active_weeks += 1;
        check_week -= 1;
    }

    // 運動金曲排行
    let mut song_counts: HashMap<String, u32> = HashMap::new();
    for log in logs {
        let trimmed = log.song_title.trim();
        if !trimmed.is_empty() {
            *song_counts.entry(trimmed.to_string()).or_insert(0) += 1;
        }
    }
    let mut top_songs: Vec<SongStat> = song_counts
        .into_iter()
        .map(|(title, count)| SongStat { title, count })
        .collect();
    top_songs.sort_by(|a, b| b.count.cmp(&a.count).then_with(|| a.title.cmp(&b.title)));
    top_songs.truncate(8);

    // 近 14 天關節不適彙整
    let mut joint_map: HashMap<JointArea, (String, u32)> = HashMap::new();
    for jf in joint_feedback {
        if let Some(d) = parse_iso_date_to_days(&jf.date_iso) {
            let diff = today_days - d;
            if (0..=14).contains(&diff) {
                let entry = joint_map
                    .entry(jf.area)
                    .or_insert_with(|| (jf.date_iso.clone(), 0));
                if jf.date_iso > entry.0 {
                    entry.0 = jf.date_iso.clone();
                }
                entry.1 += 1;
            }
        }
    }
    let mut recent_joint_alerts: Vec<JointAlertSummary> = joint_map
        .into_iter()
        .map(|(area, (last_date, count))| JointAlertSummary {
            area,
            area_label_zh: joint_area_label_zh(area).to_string(),
            last_reported_date: last_date,
            count_last_14_days: count,
        })
        .collect();
    recent_joint_alerts.sort_by(|a, b| b.count_last_14_days.cmp(&a.count_last_14_days));

    // 智慧進階建議：若近 28 天有 >= 6 次基礎版紀錄，多數為「輕鬆」或「剛剛好」，且近 14 天無關節不適
    let recent_basic_logs: Vec<&WorkoutLog> = logs
        .iter()
        .filter(|l| {
            if l.tier != DifficultyTier::Basic {
                return false;
            }
            if let Some(d) = parse_iso_date_to_days(&l.date_iso) {
                let diff = today_days - d;
                (0..=28).contains(&diff)
            } else {
                false
            }
        })
        .collect();

    let upgrade_recommendation = if recent_basic_logs.len() >= 6 && recent_joint_alerts.is_empty() {
        let comfortable_count = recent_basic_logs
            .iter()
            .filter(|l| l.rpe == RpeFeeling::Easy || l.rpe == RpeFeeling::JustRight)
            .count();
        if comfortable_count * 4 >= recent_basic_logs.len() * 3 {
            Some(UpgradeRecommendation {
                should_suggest: true,
                title_zh: "基礎動作已很穩定，可以試試「進階加強版」囉！".to_string(),
                reason_zh: format!(
                    "您在近 4 週已完成 {} 次基礎版訓練，且體感大多輕鬆穩健、關節舒適無不適。建議可以先從部分動作嘗試升級！",
                    recent_basic_logs.len()
                ),
            })
        } else {
            None
        }
    } else {
        None
    };

    ProgressStats {
        total_sessions,
        total_minutes,
        this_week_sessions,
        consecutive_active_weeks,
        top_songs,
        recent_joint_alerts,
        upgrade_recommendation,
    }
}

/// 產生強型別版本化備份 JSON
pub fn create_backup_json(mut envelope: BackupEnvelope) -> Result<String, String> {
    envelope.schema_version = CURRENT_BACKUP_SCHEMA_VERSION;
    if envelope.app_name.trim().is_empty() {
        envelope.app_name = "50plus-bodyweight-strength".to_string();
    }
    serde_json::to_string_pretty(&envelope).map_err(|e| format!("序列化備份失敗：{}", e))
}

/// 驗證並解析匯入的備份 JSON
pub fn validate_backup_json(raw: &str) -> Result<BackupEnvelope, String> {
    let envelope: BackupEnvelope =
        serde_json::from_str(raw).map_err(|e| format!("備份檔格式不正確：{}", e))?;
    if envelope.schema_version == 0 || envelope.schema_version > CURRENT_BACKUP_SCHEMA_VERSION {
        return Err(format!(
            "不支援的備份版本 v{}（目前僅支援 v1）",
            envelope.schema_version
        ));
    }
    Ok(envelope)
}

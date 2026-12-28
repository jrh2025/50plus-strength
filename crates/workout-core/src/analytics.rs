use std::collections::{BTreeMap, HashMap, HashSet};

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

    // 依週索引統計每週完成次數（排除未來日期避免灌水統計）
    let mut sessions_by_week: BTreeMap<i64, u32> = BTreeMap::new();
    for log in logs {
        if let Some(d) = parse_iso_date_to_days(&log.date_iso) {
            if today_days > 0 && d > today_days {
                continue;
            }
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

    // 近 14 天關節不適彙整（排除 severity == 0 的異常紀錄）
    let mut joint_map: HashMap<JointArea, (String, u32)> = HashMap::new();
    for jf in joint_feedback {
        if jf.severity == 0 {
            continue;
        }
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

/// 驗證並解析匯入的備份 JSON（未傳入裝置當日日期時，以 exported_at 為輔助上限）
pub fn validate_backup_json(raw: &str) -> Result<BackupEnvelope, String> {
    validate_backup_json_with_today(raw, None)
}

/// 驗證並解析匯入的備份 JSON（傳入裝置當日日期 today_iso 以阻擋偽造未來 exported_at 繞過檢查）
pub fn validate_backup_json_with_today(
    raw: &str,
    today_iso: Option<&str>,
) -> Result<BackupEnvelope, String> {
    const MAX_BACKUP_BYTES: usize = 10 * 1024 * 1024;
    const MAX_RECORDS: usize = 10_000;
    const MAX_DURATION_SEC: u32 = 86_400;
    const ALLOWED_APP_NAME: &str = "50plus-bodyweight-strength";
    const ALLOWED_LANGS: [&str; 4] = ["zh-TW", "en", "ja", "zh-CN"];

    if raw.len() > MAX_BACKUP_BYTES {
        return Err("備份檔過大（上限 10 MB）".to_string());
    }

    let envelope: BackupEnvelope =
        serde_json::from_str(raw).map_err(|e| format!("備份檔格式不正確：{}", e))?;
    if envelope.schema_version == 0 || envelope.schema_version > CURRENT_BACKUP_SCHEMA_VERSION {
        return Err(format!(
            "不支援的備份版本 v{}（目前僅支援 v1）",
            envelope.schema_version
        ));
    }
    if envelope.app_name != ALLOWED_APP_NAME {
        return Err(format!(
            "備份來源應用程式不符（預期 {}，實際 {}）",
            ALLOWED_APP_NAME, envelope.app_name
        ));
    }

    // 驗證偏好設定範圍與白名單
    let p = &envelope.preferences;
    if !p.voice_rate.is_finite() || !(0.5..=2.0).contains(&p.voice_rate) {
        return Err("語音語速數值超出合理範圍（0.5～2.0）".to_string());
    }
    if !ALLOWED_LANGS.contains(&p.language.as_str()) {
        return Err(format!("不支援的語言設定：{}", p.language));
    }
    if p.user_nickname.chars().count() > 40 {
        return Err("個人暱稱長度超過上限（40 字元）".to_string());
    }
    if p.favorite_songs.len() > 100 {
        return Err("常用歌單筆數超過上限（100 筆）".to_string());
    }
    if p.linked_tracks.len() > 200 {
        return Err("連結音樂筆數超過上限（200 筆）".to_string());
    }
    for tr in &p.linked_tracks {
        let uri = tr.uri_or_key.trim();
        let valid_uri = match tr.source_type.as_str() {
            "builtin" => uri.starts_with("builtin_"),
            "android_uri" => uri.starts_with("content://"),
            "web_blob" => !uri.is_empty() && !uri.contains("://"),
            _ => false,
        };
        if !valid_uri {
            return Err(format!("偵測到不安全的音樂來源或連結：{}", tr.title));
        }
    }

    // 若有提供裝置當日 today_iso，嚴格限制 exported_at 與所有紀錄日期皆不得超過 today_iso + 2 天
    let export_days = envelope
        .exported_at
        .get(0..10)
        .and_then(parse_iso_date_to_days);
    let today_days = today_iso.and_then(parse_iso_date_to_days);

    if let Some(td) = today_days {
        let exp_d = export_days.ok_or_else(|| {
            format!("備份匯出日期格式無效：{}", envelope.exported_at)
        })?;
        if exp_d > td + 2 {
            return Err(format!("備份匯出日期為異常未來日期：{}", envelope.exported_at));
        }
    }

    // 驗證運動紀錄筆數、重複 ID、日期與時長
    if envelope.workout_logs.len() > MAX_RECORDS {
        return Err(format!("運動紀錄筆數超過上限（{} 筆）", MAX_RECORDS));
    }
    let mut seen_log_ids = HashSet::new();
    for log in &envelope.workout_logs {
        let id = log.id.trim();
        if id.is_empty() {
            return Err("備份檔包含空白 ID 的運動紀錄".to_string());
        }
        if !seen_log_ids.insert(id.to_string()) {
            return Err(format!("備份檔包含重複的運動紀錄 ID：{}", id));
        }
        let log_days = parse_iso_date_to_days(&log.date_iso)
            .ok_or_else(|| format!("運動紀錄日期格式無效：{}", log.date_iso))?;
        if let Some(td) = today_days {
            if log_days > td + 2 {
                return Err(format!("運動紀錄包含異常未來日期：{}", log.date_iso));
            }
        }
        if let Some(exp_d) = export_days {
            if log_days > exp_d + 2 {
                return Err(format!("運動紀錄包含異常未來日期：{}", log.date_iso));
            }
        }
        if log.duration_sec > MAX_DURATION_SEC {
            return Err(format!(
                "運動紀錄時長超出合理範圍：{} 秒",
                log.duration_sec
            ));
        }
    }

    // 驗證關節回饋筆數、重複 ID、日期與嚴重度
    if envelope.joint_feedback.len() > MAX_RECORDS {
        return Err(format!("關節紀錄筆數超過上限（{} 筆）", MAX_RECORDS));
    }
    let mut seen_jf_ids = HashSet::new();
    for jf in &envelope.joint_feedback {
        let id = jf.id.trim();
        if id.is_empty() {
            return Err("備份檔包含空白 ID 的關節紀錄".to_string());
        }
        if !seen_jf_ids.insert(id.to_string()) {
            return Err(format!("備份檔包含重複的關節紀錄 ID：{}", id));
        }
        let jf_days = parse_iso_date_to_days(&jf.date_iso)
            .ok_or_else(|| format!("關節紀錄日期格式無效：{}", jf.date_iso))?;
        if let Some(td) = today_days {
            if jf_days > td + 2 {
                return Err(format!("關節紀錄包含異常未來日期：{}", jf.date_iso));
            }
        }
        if let Some(exp_d) = export_days {
            if jf_days > exp_d + 2 {
                return Err(format!("關節紀錄包含異常未來日期：{}", jf.date_iso));
            }
        }
        if !(1..=3).contains(&jf.severity) {
            return Err(format!("關節紀錄嚴重度數值無效：{}", jf.severity));
        }
    }

    Ok(envelope)
}

pub mod analytics;
pub mod catalog;
pub mod models;
pub mod planner;

pub use analytics::{
    compute_progress_stats, create_backup_json, validate_backup_json,
    validate_backup_json_with_today,
};
pub use catalog::{
    all_exercises, all_tiers_metadata, day_label_zh, expert_reserved_slots, find_exercise,
    standard_cooldown_steps, standard_warmup_steps, weekly_templates,
};
pub use models::*;
pub use planner::{build_day_plan, compile_workout_steps, filter_recent_joint_feedback};

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    #[test]
    fn catalog_has_30_exercises_with_bidirectional_links() {
        let exercises = all_exercises();
        assert_eq!(exercises.len(), 30);

        let basic_count = exercises
            .iter()
            .filter(|e| e.tier == DifficultyTier::Basic)
            .count();
        let adv_count = exercises
            .iter()
            .filter(|e| e.tier == DifficultyTier::Advanced)
            .count();
        let expert_count = exercises
            .iter()
            .filter(|e| e.tier == DifficultyTier::Expert)
            .count();
        assert_eq!(basic_count, 10);
        assert_eq!(adv_count, 10);
        assert_eq!(expert_count, 10);

        // 驗證三階段 1 對 1 升降階關聯雙向一致
        for ex in &exercises {
            match ex.tier {
                DifficultyTier::Basic => {
                    let up_id = ex.upgrade_to_id.as_ref().expect("基礎版必須有 upgrade_to_id");
                    let up_ex = find_exercise(up_id).expect("upgrade_to_id 必須存在");
                    assert_eq!(up_ex.downgrade_to_id.as_deref(), Some(ex.id.as_str()));
                }
                DifficultyTier::Advanced => {
                    let down_id = ex
                        .downgrade_to_id
                        .as_ref()
                        .expect("進階版必須有 downgrade_to_id");
                    let down_ex = find_exercise(down_id).expect("downgrade_to_id 必須存在");
                    assert_eq!(down_ex.upgrade_to_id.as_deref(), Some(ex.id.as_str()));

                    let up_id = ex.upgrade_to_id.as_ref().expect("進階版必須有 upgrade_to_id");
                    let up_ex = find_exercise(up_id).expect("upgrade_to_id 必須存在");
                    assert_eq!(up_ex.downgrade_to_id.as_deref(), Some(ex.id.as_str()));
                }
                DifficultyTier::Expert => {
                    let down_id = ex
                        .downgrade_to_id
                        .as_ref()
                        .expect("高階版必須有 downgrade_to_id");
                    let down_ex = find_exercise(down_id).expect("downgrade_to_id 必須存在");
                    assert_eq!(down_ex.upgrade_to_id.as_deref(), Some(ex.id.as_str()));
                }
            }
        }
    }

    #[test]
    fn weekly_schedules_cover_all_7_days_for_both_tiers() {
        for tier in [
            DifficultyTier::Basic,
            DifficultyTier::Advanced,
            DifficultyTier::Expert,
        ] {
            let tpl = weekly_templates(tier);
            assert_eq!(tpl.len(), 7);
            for day_tpl in &tpl {
                for item in &day_tpl.items {
                    assert!(
                        find_exercise(&item.exercise_id).is_some(),
                        "課表動作 {} 不存在",
                        item.exercise_id
                    );
                }
            }
        }
    }

    #[test]
    fn quick_mode_converts_standard_day_to_2_round_circuit() {
        let req = BuildDayPlanRequest {
            tier: DifficultyTier::Basic,
            day: DayOfWeek::Mon,
            quick_mode: true,
            onboarding_two_week_mode: false,
            exercise_overrides: HashMap::new(),
            recent_joint_feedback: vec![],
        };
        let plan = build_day_plan(&req);
        assert_eq!(plan.mode, DayMode::Circuit);
        assert_eq!(plan.circuit_rounds, 2);
        assert_eq!(plan.estimated_minutes, 10);

        let steps = compile_workout_steps(&plan);
        assert!(steps.iter().any(|s| s.phase == WorkoutPhase::Warmup));
        assert!(steps.iter().any(|s| s.phase == WorkoutPhase::Main));
        assert!(steps.iter().any(|s| s.phase == WorkoutPhase::Cooldown));
    }

    #[test]
    fn unilateral_exercise_expands_left_switch_right() {
        let req = BuildDayPlanRequest {
            tier: DifficultyTier::Basic,
            day: DayOfWeek::Mon, // 含 basic_03 扶椅側抬腿（UnilateralReps）
            quick_mode: false,
            onboarding_two_week_mode: true,
            exercise_overrides: HashMap::new(),
            recent_joint_feedback: vec![],
        };
        let plan = build_day_plan(&req);
        // 新手前兩週適應期應為 2 組、次數上限 8
        let first = &plan.items[0];
        assert_eq!(first.sets, 2);
        assert_eq!(first.target_reps, Some(8));

        let steps = compile_workout_steps(&plan);
        let switch_steps: Vec<_> = steps
            .iter()
            .filter(|s| s.step_type == WorkoutStepType::SideSwitch)
            .collect();
        // basic_03 做 2 組，應有 2 次換邊步驟
        assert_eq!(switch_steps.len(), 2);
    }

    #[test]
    fn joint_feedback_generates_downgrade_suggestion_on_advanced_day() {
        let req = BuildDayPlanRequest {
            tier: DifficultyTier::Advanced,
            day: DayOfWeek::Mon, // 含 adv_01 徒手深蹲、adv_03 後跨弓箭步（Knee）
            quick_mode: false,
            onboarding_two_week_mode: false,
            exercise_overrides: HashMap::new(),
            recent_joint_feedback: vec![JointFeedback {
                id: "jf1".to_string(),
                date_iso: "2026-12-15".to_string(),
                area: JointArea::Knee,
                severity: 1,
                exercise_id: Some("adv_01".to_string()),
                note: "左膝微痠".to_string(),
            }],
        };
        let plan = build_day_plan(&req);
        assert!(!plan.joint_suggestions.is_empty());
        assert_eq!(
            plan.items[0].joint_protection_suggested_id.as_deref(),
            Some("basic_01")
        );
    }

    #[test]
    fn analytics_and_backup_roundtrip() {
        let logs = vec![
            WorkoutLog {
                id: "l1".to_string(),
                date_iso: "2026-12-07".to_string(),
                completed_at: "2026-12-07T08:30:00Z".to_string(),
                tier: DifficultyTier::Basic,
                day_of_week: DayOfWeek::Mon,
                theme_zh: "下肢肌力日".to_string(),
                quick_mode: false,
                duration_sec: 900,
                rpe: RpeFeeling::Easy,
                song_title: "Standing Tall".to_string(),
                notes: "".to_string(),
                completed_exercises: vec![],
                downgraded_exercise_ids: vec![],
                rest_checklist: vec![],
                user_nickname: String::new(),
            },
            WorkoutLog {
                id: "l2".to_string(),
                date_iso: "2026-12-09".to_string(),
                completed_at: "2026-12-09T08:30:00Z".to_string(),
                tier: DifficultyTier::Basic,
                day_of_week: DayOfWeek::Wed,
                theme_zh: "動態恢復日".to_string(),
                quick_mode: false,
                duration_sec: 1200,
                rpe: RpeFeeling::JustRight,
                song_title: "Standing Tall".to_string(),
                notes: "".to_string(),
                completed_exercises: vec![],
                downgraded_exercise_ids: vec![],
                rest_checklist: vec![],
                user_nickname: String::new(),
            },
            WorkoutLog {
                id: "l3".to_string(),
                date_iso: "2026-12-14".to_string(),
                completed_at: "2026-12-14T08:30:00Z".to_string(),
                tier: DifficultyTier::Basic,
                day_of_week: DayOfWeek::Mon,
                theme_zh: "下肢肌力日".to_string(),
                quick_mode: false,
                duration_sec: 960,
                rpe: RpeFeeling::Easy,
                song_title: "Cedar Tides".to_string(),
                notes: "".to_string(),
                completed_exercises: vec![],
                downgraded_exercise_ids: vec![],
                rest_checklist: vec![],
                user_nickname: String::new(),
            },
            WorkoutLog {
                id: "l4".to_string(),
                date_iso: "2026-12-16".to_string(),
                completed_at: "2026-12-16T08:30:00Z".to_string(),
                tier: DifficultyTier::Basic,
                day_of_week: DayOfWeek::Wed,
                theme_zh: "動態恢復日".to_string(),
                quick_mode: false,
                duration_sec: 1500,
                rpe: RpeFeeling::Easy,
                song_title: "Standing Tall".to_string(),
                notes: "".to_string(),
                completed_exercises: vec![],
                downgraded_exercise_ids: vec![],
                rest_checklist: vec![],
                user_nickname: String::new(),
            },
        ];

        let stats = compute_progress_stats(&logs, &[], "2026-12-16");
        assert_eq!(stats.total_sessions, 4);
        assert_eq!(stats.this_week_sessions, 2);
        assert_eq!(stats.consecutive_active_weeks, 2);
        assert_eq!(stats.top_songs[0].title, "Standing Tall");
        assert_eq!(stats.top_songs[0].count, 3);

        let envelope = BackupEnvelope {
            schema_version: 1,
            app_name: "50plus-bodyweight-strength".to_string(),
            exported_at: "2026-12-16T10:00:00Z".to_string(),
            preferences: UserPreferences::default(),
            workout_logs: logs,
            joint_feedback: vec![],
        };
        let json = create_backup_json(envelope).expect("建立備份失敗");
        let parsed = validate_backup_json(&json).expect("解析備份失敗");
        assert_eq!(parsed.workout_logs.len(), 4);
    }

    #[test]
    fn expert_tier_full_plan_routine_id_and_backward_compat_backup() {
        assert_eq!(UserPreferences::default().font_scale, FontScale::Normal);
        assert_eq!(UserPreferences::default().language, "zh-TW");

        let tiers = all_tiers_metadata();
        assert_eq!(tiers.len(), 3);
        assert_eq!(tiers[2].tier, DifficultyTier::Expert);
        assert!(tiers[2].is_available);
        assert_eq!(tiers[2].exercise_count, 10);

        let req = BuildDayPlanRequest {
            tier: DifficultyTier::Expert,
            day: DayOfWeek::Mon,
            quick_mode: false,
            onboarding_two_week_mode: false,
            exercise_overrides: HashMap::new(),
            recent_joint_feedback: vec![JointFeedback {
                id: "jf_exp".to_string(),
                date_iso: "2026-12-15".to_string(),
                area: JointArea::Knee,
                severity: 1,
                exercise_id: Some("expert_01".to_string()),
                note: "膝蓋微緊".to_string(),
            }],
        };
        let plan = build_day_plan(&req);
        assert!(!plan.is_coming_soon);
        assert_eq!(plan.items.len(), 4);
        assert_eq!(
            plan.items[0].joint_protection_suggested_id.as_deref(),
            Some("adv_01")
        );

        let steps = compile_workout_steps(&plan);
        assert!(steps.iter().any(|s| s.routine_id.as_deref() == Some("warmup_march")));
        assert!(steps.iter().any(|s| s.routine_id.as_deref() == Some("cooldown_chest")));

        // 驗證全部 30 項動作（含高階版 10 項）與 6 項暖身／緩和皆帶有原圖路徑
        let exercises = catalog::all_exercises();
        assert_eq!(exercises.len(), 30);
        for ex in &exercises {
            assert!(
                ex.image_path.starts_with("/assets/exercises/") && ex.image_path.ends_with(".webp"),
                "動作 {} 缺少原圖路徑",
                ex.id
            );
        }
        for r in catalog::standard_warmup_steps()
            .into_iter()
            .chain(catalog::standard_cooldown_steps())
        {
            assert!(
                r.image_path.starts_with("/assets/exercises/") && r.image_path.ends_with(".webp"),
                "暖身/緩和步驟 {} 缺少原圖路徑",
                r.id
            );
        }

        // 驗證跟練步驟中暖身、高階主動作與緩和步驟皆正確帶入 image_path
        let warmup_step = steps
            .iter()
            .find(|s| s.routine_id.as_deref() == Some("warmup_march"))
            .expect("應含 warmup_march");
        assert_eq!(
            warmup_step.image_path.as_deref(),
            Some("/assets/exercises/warmup_march.webp")
        );

        let expert_step = steps
            .iter()
            .find(|s| s.exercise_id.as_deref() == Some("expert_01"))
            .expect("應含 expert_01");
        assert_eq!(
            expert_step.image_path.as_deref(),
            Some("/assets/exercises/expert_01.webp")
        );

        let cooldown_step = steps
            .iter()
            .find(|s| s.routine_id.as_deref() == Some("cooldown_chest"))
            .expect("應含 cooldown_chest");
        assert_eq!(
            cooldown_step.image_path.as_deref(),
            Some("/assets/exercises/cooldown_chest.webp")
        );

        // 驗證不含 linked_tracks / active_music_id 的舊版 v1 備份仍能向下相容解析
        let legacy_json = r#"{
          "schema_version": 1,
          "app_name": "50plus-bodyweight-strength",
          "exported_at": "2026-12-16T10:00:00Z",
          "preferences": {
            "tier": "basic",
            "onboarding_two_week_mode": true,
            "font_scale": "large",
            "voice_enabled": true,
            "voice_rate": 0.95,
            "metronome_enabled": true,
            "favorite_songs": ["Standing Tall"]
          },
          "workout_logs": [],
          "joint_feedback": []
        }"#;
        let parsed = validate_backup_json(legacy_json).expect("舊版備份須相容");
        assert!(parsed.preferences.linked_tracks.is_empty());
        assert!(parsed.preferences.active_music_id.is_none());
        assert_eq!(parsed.preferences.language, "zh-TW");
        assert_eq!(parsed.preferences.user_nickname, "");

        // 驗證新版含 user_nickname 的備份可完整保留暱稱
        let mut with_nick = parsed;
        with_nick.preferences.user_nickname = "阿華".to_string();
        let serialized = create_backup_json(with_nick).expect("序列化應成功");
        let reparsed = validate_backup_json(&serialized).expect("反序列化應成功");
        assert_eq!(reparsed.preferences.user_nickname, "阿華");
    }

    #[test]
    fn basic_tier_joint_protection_and_side_switch_6s() {
        let feedback = vec![JointFeedback {
            id: "jf_b1".to_string(),
            date_iso: "2026-12-25".to_string(),
            area: JointArea::Knee,
            severity: 1,
            exercise_id: Some("basic_01".to_string()),
            note: "膝蓋微痠".to_string(),
        }];
        let plan = build_day_plan(&BuildDayPlanRequest {
            tier: DifficultyTier::Basic,
            day: DayOfWeek::Mon,
            quick_mode: false,
            onboarding_two_week_mode: true,
            exercise_overrides: HashMap::new(),
            recent_joint_feedback: feedback,
        });
        assert!(
            !plan.joint_suggestions.is_empty(),
            "基礎版遇到關節不適也應提供溫和保護提示"
        );
        assert!(plan
            .joint_suggestions
            .iter()
            .all(|s| s.original_exercise_id == s.suggested_exercise_id));

        let steps = compile_workout_steps(&plan);
        let side_step = steps
            .iter()
            .find(|s| s.step_type == WorkoutStepType::SideSwitch)
            .expect("週一應包含單邊換邊步驟");
        assert_eq!(side_step.target_seconds, 6);
    }

    #[test]
    fn strict_iso_date_validation() {
        assert!(planner::parse_iso_date_to_days("2024-02-29").is_some());
        assert!(planner::parse_iso_date_to_days("2025-02-29").is_none());
        assert!(planner::parse_iso_date_to_days("2026-02-31").is_none());
        assert!(planner::parse_iso_date_to_days("2026-04-31").is_none());
        assert!(planner::parse_iso_date_to_days("2026-13-01").is_none());
        assert!(planner::parse_iso_date_to_days("2026-2-5").is_none());
    }

    #[test]
    fn validate_backup_rejects_tampered_payloads() {
        // 錯誤 app_name
        let wrong_app = r#"{"schema_version":1,"app_name":"other-app","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[],"joint_feedback":[]}"#;
        assert!(validate_backup_json(wrong_app).is_err());

        // 異常 voice_rate
        let bad_rate = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":99.0,"metronome_enabled":true},"workout_logs":[],"joint_feedback":[]}"#;
        assert!(validate_backup_json(bad_rate).is_err());

        // 非法 language
        let bad_lang = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true,"language":"xx-YY"},"workout_logs":[],"joint_feedback":[]}"#;
        assert!(validate_backup_json(bad_lang).is_err());

        // 外部 https linked_track
        let bad_track = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true,"linked_tracks":[{"id":"t1","title":"evil","source_type":"android_uri","uri_or_key":"https://evil.example/a.mp3"}]},"workout_logs":[],"joint_feedback":[]}"#;
        assert!(validate_backup_json(bad_track).is_err());

        // 重複 ID / 超大時長 / 未來日期 / 非法嚴重度
        let bad_log_dur = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[{"id":"dup","date_iso":"2026-12-25","completed_at":"2026-12-25T00:00:00Z","tier":"basic","day_of_week":"fri","theme_zh":"t","quick_mode":false,"duration_sec":4294967295,"rpe":"easy"}],"joint_feedback":[]}"#;
        assert!(validate_backup_json(bad_log_dur).is_err());

        let dup_log = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[{"id":"dup","date_iso":"2026-12-25","completed_at":"2026-12-25T00:00:00Z","tier":"basic","day_of_week":"fri","theme_zh":"t","quick_mode":false,"duration_sec":600,"rpe":"easy"},{"id":"dup","date_iso":"2026-12-24","completed_at":"2026-12-24T00:00:00Z","tier":"basic","day_of_week":"thu","theme_zh":"t","quick_mode":false,"duration_sec":600,"rpe":"easy"}],"joint_feedback":[]}"#;
        assert!(validate_backup_json(dup_log).is_err());

        let future_log = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[{"id":"f1","date_iso":"2027-01-10","completed_at":"2027-01-10T00:00:00Z","tier":"basic","day_of_week":"sun","theme_zh":"t","quick_mode":false,"duration_sec":600,"rpe":"easy"}],"joint_feedback":[]}"#;
        assert!(validate_backup_json(future_log).is_err());

        let bad_sev = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-25T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[],"joint_feedback":[{"id":"j1","date_iso":"2026-12-25","area":"knee","severity":255,"exercise_id":null,"note":""}]}"#;
        assert!(validate_backup_json(bad_sev).is_err());
    }

    #[test]
    fn future_logs_do_not_inflate_weekly_stats() {
        let future_log = WorkoutLog {
            id: "future_1".to_string(),
            date_iso: "2026-12-30".to_string(),
            completed_at: "2026-12-30T08:00:00Z".to_string(),
            tier: DifficultyTier::Basic,
            day_of_week: DayOfWeek::Wed,
            theme_zh: "未來測試".to_string(),
            quick_mode: false,
            duration_sec: 600,
            rpe: RpeFeeling::Easy,
            song_title: String::new(),
            notes: String::new(),
            completed_exercises: vec![],
            downgraded_exercise_ids: vec![],
            rest_checklist: vec![],
            user_nickname: String::new(),
        };
        let stats = compute_progress_stats(&[future_log], &[], "2026-12-25");
        assert_eq!(stats.this_week_sessions, 0);
        assert_eq!(stats.consecutive_active_weeks, 0);
    }

    #[test]
    fn validate_backup_blocks_forged_future_exported_at_and_joint_dates() {
        // 偽造 exported_at = 2100 搭配 2099 年運動紀錄，必須被拒絕
        let forged_export = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2100-01-01T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[{"id":"f2099","date_iso":"2099-01-01","completed_at":"2099-01-01T00:00:00Z","tier":"basic","day_of_week":"thu","theme_zh":"t","quick_mode":false,"duration_sec":600,"rpe":"easy"}],"joint_feedback":[]}"#;
        assert!(validate_backup_json_with_today(forged_export, Some("2026-12-28")).is_err());

        // 關節回饋為未來日期（即使 exported_at 正常）也必須被拒絕
        let future_joint = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-28T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[],"joint_feedback":[{"id":"j_future","date_iso":"2027-02-01","area":"knee","severity":1,"exercise_id":null,"note":""}]}"#;
        assert!(validate_backup_json_with_today(future_joint, Some("2026-12-28")).is_err());

        // 當日與 +2 天時區容錯內應合法通過
        let valid_tz = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-29T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[{"id":"ok1","date_iso":"2026-12-30","completed_at":"2026-12-30T00:00:00Z","tier":"basic","day_of_week":"wed","theme_zh":"t","quick_mode":false,"duration_sec":600,"rpe":"easy"}],"joint_feedback":[{"id":"j_ok","date_iso":"2026-12-28","area":"knee","severity":1,"exercise_id":null,"note":""}]}"#;
        assert!(validate_backup_json_with_today(valid_tz, Some("2026-12-28")).is_ok());

        // 無 today_iso 參數時，關節回饋仍受 exported_at + 2 天約束
        let bad_joint_vs_export = r#"{"schema_version":1,"app_name":"50plus-bodyweight-strength","exported_at":"2026-12-28T00:00:00Z","preferences":{"tier":"basic","onboarding_two_week_mode":true,"font_scale":"normal","voice_enabled":true,"voice_rate":1.0,"metronome_enabled":true},"workout_logs":[],"joint_feedback":[{"id":"j_bad","date_iso":"2027-01-10","area":"knee","severity":1,"exercise_id":null,"note":""}]}"#;
        assert!(validate_backup_json(bad_joint_vs_export).is_err());
    }
}

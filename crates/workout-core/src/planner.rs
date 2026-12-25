use std::collections::{HashMap, HashSet};

use crate::catalog::{
    find_exercise, standard_cooldown_steps, standard_warmup_steps, weekly_templates,
};
use crate::models::{
    joint_area_label_zh, BuildDayPlanRequest, DayMode, DayPlan, DifficultyTier, ExerciseKind,
    JointArea, JointFeedback, JointProtectionSuggestion, PlannedExerciseItem, WorkoutPhase,
    WorkoutStep, WorkoutStepType,
};

fn tier_rank(tier: DifficultyTier) -> u8 {
    match tier {
        DifficultyTier::Basic => 0,
        DifficultyTier::Advanced => 1,
        DifficultyTier::Expert => 2,
    }
}

/// 根據請求建立當日課表計畫（支援新手適應期、10 分鐘快速版、單動作升降階、關節保護建議）
pub fn build_day_plan(req: &BuildDayPlanRequest) -> DayPlan {
    let templates = weekly_templates(req.tier);
    let template = templates
        .into_iter()
        .find(|t| t.day == req.day)
        .expect("每週七天皆須有課表模板");

    // 彙整近期不適關節集合
    let affected_joints = collect_affected_joints(&req.recent_joint_feedback);

    let mut mode = template.mode;
    let mut circuit_rounds = template.circuit_rounds;
    let mut rest_between_sets_sec = template.rest_between_sets_sec;
    let mut rest_between_rounds_sec = template.rest_between_rounds_sec;

    // 手冊第 4 頁：「時間有限（10 分鐘快速版）：保留當天課表內容，調整為 1～2 組或循環法（連續各做 1 組後休 1 分鐘，重複 2 輪）」
    if req.quick_mode && (mode == DayMode::StandardSets || mode == DayMode::Circuit) {
        mode = DayMode::Circuit;
        circuit_rounds = 2;
        rest_between_sets_sec = 15;
        rest_between_rounds_sec = 60;
    }

    let mut items = Vec::new();
    let mut joint_suggestions = Vec::new();
    let mut equipment_set: Vec<String> = Vec::new();

    for tpl_item in &template.items {
        let orig_ex = find_exercise(&tpl_item.exercise_id)
            .expect("課表動作 ID 必須存在於動作主檔");

        let active_id = req
            .exercise_overrides
            .get(&tpl_item.exercise_id)
            .cloned()
            .unwrap_or_else(|| tpl_item.exercise_id.clone());

        let active_ex = find_exercise(&active_id).unwrap_or_else(|| orig_ex.clone());

        let is_downgraded = tier_rank(active_ex.tier) < tier_rank(orig_ex.tier);
        let is_upgraded = tier_rank(active_ex.tier) > tier_rank(orig_ex.tier);

        // 決定組數與次數／秒數
        let mut sets = tpl_item.default_sets;
        let mut target_reps = tpl_item.target_reps;
        let mut target_seconds = tpl_item.target_seconds;
        let mut note_zh = tpl_item.note_zh.clone();

        // 若降階成靜態維持或升級成靜態維持，微調目標單位避免出現「次數/秒數不符」
        if active_ex.kind == ExerciseKind::IsometricHold && target_seconds.is_none() {
            target_reps = None;
            target_seconds = Some(if active_ex.tier == DifficultyTier::Basic {
                20
            } else {
                30
            });
            note_zh = format!("維持 {} 秒", target_seconds.unwrap_or(20));
        } else if active_ex.kind != ExerciseKind::IsometricHold && target_reps.is_none() {
            target_seconds = None;
            target_reps = Some(10);
            note_zh = "8～12 次".to_string();
        }

        // 手冊第 4 頁：「前兩週先求姿勢穩定、關節無不適，每組做 8 次即可」
        if req.onboarding_two_week_mode && req.tier == DifficultyTier::Basic {
            sets = sets.min(2);
            if let Some(reps) = target_reps {
                let capped = match active_ex.kind {
                    ExerciseKind::AlternatingReps => reps.min(12), // 左右各 6 次
                    _ => reps.min(8),
                };
                target_reps = Some(capped);
            }
            if let Some(secs) = target_seconds {
                target_seconds = Some(secs.min(15));
            }
        }

        if req.quick_mode {
            sets = circuit_rounds;
        }

        // 關節保護自動比對：檢查當前執行動作是否負荷到使用者近期不適的關節
        let mut joint_protection_suggested_id = None;
        let mut joint_protection_reason_zh = None;

        if let Some(matched_area) = active_ex
            .joint_load_areas
            .iter()
            .find(|area| affected_joints.contains_key(area))
            .copied()
        {
            let area_label = joint_area_label_zh(matched_area);
            if let Some(downgrade_id) = &active_ex.downgrade_to_id {
                if let Some(safe_ex) = find_exercise(downgrade_id) {
                    joint_protection_suggested_id = Some(safe_ex.id.clone());
                    joint_protection_reason_zh = Some(format!(
                        "您近期曾紀錄「{}」不適，建議可切換為「{}」減輕關節負荷",
                        area_label, safe_ex.name_zh
                    ));
                    joint_suggestions.push(JointProtectionSuggestion {
                        affected_area: matched_area,
                        area_label_zh: area_label.to_string(),
                        original_exercise_id: tpl_item.exercise_id.clone(),
                        original_name_zh: active_ex.name_zh.clone(),
                        suggested_exercise_id: safe_ex.id.clone(),
                        suggested_name_zh: safe_ex.name_zh.clone(),
                    });
                }
            } else {
                // 基礎版已是最溫和入門動作，改提供溫和減量保護提示（suggested_exercise_id 同原 ID 供前端區分）
                joint_protection_reason_zh = Some(format!(
                    "您近期曾紀錄「{}」不適；此為基礎入門動作，建議縮小幅度、改做 1 組，或跟練時一鍵略過",
                    area_label
                ));
                joint_suggestions.push(JointProtectionSuggestion {
                    affected_area: matched_area,
                    area_label_zh: area_label.to_string(),
                    original_exercise_id: tpl_item.exercise_id.clone(),
                    original_name_zh: active_ex.name_zh.clone(),
                    suggested_exercise_id: active_ex.id.clone(),
                    suggested_name_zh: format!("{}（溫和減量：縮小幅度／1 組）", active_ex.name_zh),
                });
            }
        }

        // 彙整今日所需器材
        if !active_ex.equipment_zh.contains("徒手")
            && !equipment_set.iter().any(|e| e == &active_ex.equipment_zh)
        {
            equipment_set.push(active_ex.equipment_zh.clone());
        }

        let can_downgrade = active_ex.downgrade_to_id.is_some();
        let can_upgrade = active_ex.upgrade_to_id.is_some();

        items.push(PlannedExerciseItem {
            original_exercise_id: tpl_item.exercise_id.clone(),
            active_exercise_id: active_ex.id.clone(),
            exercise: active_ex,
            sets,
            target_reps,
            target_seconds,
            note_zh,
            is_downgraded,
            is_upgraded,
            can_downgrade,
            can_upgrade,
            joint_protection_suggested_id,
            joint_protection_reason_zh,
        });
    }

    if equipment_set.is_empty() {
        equipment_set.push("無需器材（穿防滑運動鞋或赤腳於安全地面）".to_string());
    }

    let warmup_steps = if mode == DayMode::FullRest {
        vec![]
    } else {
        standard_warmup_steps()
    };
    let cooldown_steps = if mode == DayMode::FullRest {
        vec![]
    } else {
        standard_cooldown_steps()
    };

    let estimated_minutes = estimate_minutes(
        mode,
        req.quick_mode,
        &items,
        circuit_rounds,
        rest_between_sets_sec,
        rest_between_rounds_sec,
        &warmup_steps,
        &cooldown_steps,
    );

    DayPlan {
        tier: req.tier,
        day: req.day,
        day_label_zh: template.day_label_zh,
        theme_zh: template.theme_zh,
        mode,
        quick_mode: req.quick_mode,
        onboarding_two_week_mode: req.onboarding_two_week_mode,
        estimated_minutes,
        required_equipment: equipment_set,
        rest_between_sets_sec,
        circuit_rounds,
        rest_between_rounds_sec,
        items,
        warmup_steps,
        cooldown_steps,
        recovery_guide_zh: template.recovery_guide_zh,
        joint_suggestions,
        is_coming_soon: false,
        coming_soon_slots: vec![],
    }
}

fn collect_affected_joints(feedback: &[JointFeedback]) -> HashMap<JointArea, u8> {
    let mut map = HashMap::new();
    for entry in feedback {
        let prev = map.get(&entry.area).copied().unwrap_or(0);
        if entry.severity > prev {
            map.insert(entry.area, entry.severity);
        }
    }
    map
}

#[allow(clippy::too_many_arguments)]
fn estimate_minutes(
    mode: DayMode,
    quick_mode: bool,
    items: &[PlannedExerciseItem],
    circuit_rounds: u8,
    rest_between_sets_sec: u16,
    rest_between_rounds_sec: u16,
    warmup: &[crate::models::RoutineStep],
    cooldown: &[crate::models::RoutineStep],
) -> u16 {
    match mode {
        DayMode::ActiveRecovery => 25,
        DayMode::FullRest => 0,
        DayMode::StandardSets => {
            let warm_sec: u32 = warmup.iter().map(|w| w.duration_sec as u32).sum();
            let cool_sec: u32 = cooldown.iter().map(|c| c.duration_sec as u32).sum();
            let mut main_sec: u32 = 0;
            for item in items {
                let single_set_sec = estimate_single_set_sec(item) as u32;
                let sets = item.sets as u32;
                main_sec += single_set_sec * sets + (rest_between_sets_sec as u32) * sets;
            }
            ((warm_sec + main_sec + cool_sec) / 60).max(1) as u16
        }
        DayMode::Circuit => {
            if quick_mode {
                return 10;
            }
            let warm_sec: u32 = warmup.iter().map(|w| w.duration_sec as u32).sum();
            let cool_sec: u32 = cooldown.iter().map(|c| c.duration_sec as u32).sum();
            let round_work_sec: u32 = items
                .iter()
                .map(|i| estimate_single_set_sec(i) as u32 + rest_between_sets_sec as u32)
                .sum();
            let total_sec = warm_sec
                + round_work_sec * (circuit_rounds as u32)
                + (rest_between_rounds_sec as u32) * (circuit_rounds.saturating_sub(1) as u32)
                + cool_sec;
            (total_sec / 60).max(1) as u16
        }
    }
}

fn estimate_single_set_sec(item: &PlannedExerciseItem) -> u16 {
    match item.exercise.kind {
        ExerciseKind::IsometricHold => item.target_seconds.unwrap_or(20),
        ExerciseKind::UnilateralReps => {
            let reps = item.target_reps.unwrap_or(10) as u16;
            reps * item.exercise.rep_tempo_sec * 2 + 3
        }
        ExerciseKind::BilateralReps | ExerciseKind::AlternatingReps => {
            let reps = item.target_reps.unwrap_or(10) as u16;
            reps * item.exercise.rep_tempo_sec
        }
    }
}

/// 將 DayPlan 編譯為線性跟練步驟序列（暖身 → 主訓練 → 緩和伸展）
pub fn compile_workout_steps(plan: &DayPlan) -> Vec<WorkoutStep> {
    let mut steps: Vec<WorkoutStep> = Vec::new();
    let mut seq = 1usize;

    // 1. 暖身步驟（快速版濃縮各 35 秒，標準版各 60 秒）
    for w in &plan.warmup_steps {
        let dur = if plan.quick_mode {
            (w.duration_sec / 2).max(30)
        } else {
            w.duration_sec
        };
        steps.push(WorkoutStep {
            step_id: format!("step_{:03}", seq),
            phase: WorkoutPhase::Warmup,
            step_type: WorkoutStepType::Warmup,
            exercise_id: None,
            routine_id: Some(w.id.clone()),
            title_zh: w.title_zh.clone(),
            subtitle_zh: "訓練前暖身・讓關節溫柔暖機".to_string(),
            image_path: (!w.image_path.is_empty()).then(|| w.image_path.clone()),
            equipment_zh: Some(w.equipment_zh.clone()),
            side_label: None,
            kind: None,
            target_reps: None,
            target_seconds: dur,
            rep_tempo_sec: None,
            peak_hold_sec: None,
            set_index: None,
            total_sets: None,
            round_index: None,
            total_rounds: None,
            next_preview_title: None,
            next_preview_image: None,
            next_preview_equipment: None,
            instructions_zh: w.description_zh.clone(),
            breathing_cue_zh: w.breathing_cue_zh.clone(),
            safety_tip_zh: "動作柔和不求快，感受關節微微發熱即可。".to_string(),
            is_downgraded: false,
            downgrade_to_id: None,
        });
        seq += 1;
    }

    // 2. 主訓練步驟
    match plan.mode {
        DayMode::StandardSets => {
            let total_items = plan.items.len();
            for (idx, item) in plan.items.iter().enumerate() {
                let safe_sets = item.sets.clamp(1, 10);
                for set_i in 1..=safe_sets {
                    append_exercise_execution_steps(
                        &mut steps,
                        &mut seq,
                        item,
                        Some(set_i),
                        Some(safe_sets),
                        None,
                        None,
                    );

                    // 判斷此組之後是否還需要休息（最後一動作的最後一組後進入伸展）
                    let is_very_last_set = idx + 1 == total_items && set_i == safe_sets;
                    if !is_very_last_set {
                        let next_item = if set_i < safe_sets {
                            item
                        } else {
                            &plan.items[idx + 1]
                        };
                        let rest_subtitle = if set_i < safe_sets {
                            format!(
                                "完成第 {} 組！喝口水，準備第 {} 組",
                                set_i,
                                set_i + 1
                            )
                        } else {
                            format!("準備換下一個動作：{}", next_item.exercise.name_zh)
                        };
                        steps.push(WorkoutStep {
                            step_id: format!("step_{:03}", seq),
                            phase: WorkoutPhase::Main,
                            step_type: WorkoutStepType::Rest,
                            exercise_id: None,
                            routine_id: None,
                            title_zh: "組間休息".to_string(),
                            subtitle_zh: rest_subtitle,
                            image_path: None,
                            equipment_zh: None,
                            side_label: None,
                            kind: None,
                            target_reps: None,
                            target_seconds: plan.rest_between_sets_sec.max(15),
                            rep_tempo_sec: None,
                            peak_hold_sec: None,
                            set_index: Some(set_i),
                            total_sets: Some(item.sets),
                            round_index: None,
                            total_rounds: None,
                            next_preview_title: Some(next_item.exercise.name_zh.clone()),
                            next_preview_image: Some(next_item.exercise.image_path.clone()),
                            next_preview_equipment: Some(next_item.exercise.equipment_zh.clone()),
                            instructions_zh: "輕鬆抖動四肢、喝一小口水，調整呼吸準備下一組。".to_string(),
                            breathing_cue_zh: "鼻子深吸氣，嘴巴慢吐氣放鬆".to_string(),
                            safety_tip_zh: "若覺得還沒喘過氣，可以按 +15 秒多休息一下。".to_string(),
                            is_downgraded: false,
                            downgrade_to_id: None,
                        });
                        seq += 1;
                    }
                }
            }
        }
        DayMode::Circuit => {
            let total_rounds = plan.circuit_rounds.clamp(1, 10);
            let total_items = plan.items.len();
            for round_i in 1..=total_rounds {
                for (idx, item) in plan.items.iter().enumerate() {
                    append_exercise_execution_steps(
                        &mut steps,
                        &mut seq,
                        item,
                        None,
                        None,
                        Some(round_i),
                        Some(total_rounds),
                    );

                    let is_last_in_round = idx + 1 == total_items;
                    let is_very_last = is_last_in_round && round_i == total_rounds;
                    if !is_very_last {
                        if !is_last_in_round {
                            let next_item = &plan.items[idx + 1];
                            steps.push(WorkoutStep {
                                step_id: format!("step_{:03}", seq),
                                phase: WorkoutPhase::Main,
                                step_type: WorkoutStepType::Rest,
                                exercise_id: None,
                                routine_id: None,
                                title_zh: "準備切換動作".to_string(),
                                subtitle_zh: format!("第 {} 輪・下一個：{}", round_i, next_item.exercise.name_zh),
                                image_path: None,
                                equipment_zh: None,
                                side_label: None,
                                kind: None,
                                target_reps: None,
                                target_seconds: plan.rest_between_sets_sec.max(12),
                                rep_tempo_sec: None,
                                peak_hold_sec: None,
                                set_index: None,
                                total_sets: None,
                                round_index: Some(round_i),
                                total_rounds: Some(total_rounds),
                                next_preview_title: Some(next_item.exercise.name_zh.clone()),
                                next_preview_image: Some(next_item.exercise.image_path.clone()),
                                next_preview_equipment: Some(next_item.exercise.equipment_zh.clone()),
                                instructions_zh: "從容就位，保持安全姿勢不急躁。".to_string(),
                                breathing_cue_zh: "保持平穩自然呼吸".to_string(),
                                safety_tip_zh: "如果椅子或牆面位置需要調整，可先按暫停或 +15 秒。".to_string(),
                                is_downgraded: false,
                                downgrade_to_id: None,
                            });
                            seq += 1;
                        } else if !plan.items.is_empty() {
                            let first_next = &plan.items[0];
                            steps.push(WorkoutStep {
                                step_id: format!("step_{:03}", seq),
                                phase: WorkoutPhase::Main,
                                step_type: WorkoutStepType::Rest,
                                exercise_id: None,
                                routine_id: None,
                                title_zh: format!("第 {} 輪完成！輪間大休息", round_i),
                                subtitle_zh: format!("休息一下，準備開始第 {} 輪", round_i + 1),
                                image_path: None,
                                equipment_zh: None,
                                side_label: None,
                                kind: None,
                                target_reps: None,
                                target_seconds: plan.rest_between_rounds_sec.max(45),
                                rep_tempo_sec: None,
                                peak_hold_sec: None,
                                set_index: None,
                                total_sets: None,
                                round_index: Some(round_i),
                                total_rounds: Some(total_rounds),
                                next_preview_title: Some(first_next.exercise.name_zh.clone()),
                                next_preview_image: Some(first_next.exercise.image_path.clone()),
                                next_preview_equipment: Some(first_next.exercise.equipment_zh.clone()),
                                instructions_zh: "喝口水、擦擦汗，讓心跳稍微緩和後再進行下一輪。".to_string(),
                                breathing_cue_zh: "鼻子深吸氣、嘴巴慢吐氣".to_string(),
                                safety_tip_zh: "量力而為，保持呼吸順暢最重要。".to_string(),
                                is_downgraded: false,
                                downgrade_to_id: None,
                            });
                            seq += 1;
                        }
                    }
                }
            }
        }
        DayMode::ActiveRecovery | DayMode::FullRest => {
            // 恢復日／休息日若直接進入跟練，則僅帶入暖身與緩和伸展
        }
    }

    // 3. 緩和伸展步驟
    for c in &plan.cooldown_steps {
        let dur = if plan.quick_mode {
            (c.duration_sec / 2).max(25)
        } else {
            c.duration_sec
        };
        steps.push(WorkoutStep {
            step_id: format!("step_{:03}", seq),
            phase: WorkoutPhase::Cooldown,
            step_type: WorkoutStepType::Cooldown,
            exercise_id: None,
            routine_id: Some(c.id.clone()),
            title_zh: c.title_zh.clone(),
            subtitle_zh: "運動後緩和伸展・放鬆緊繃肌群".to_string(),
            image_path: (!c.image_path.is_empty()).then(|| c.image_path.clone()),
            equipment_zh: Some(c.equipment_zh.clone()),
            side_label: None,
            kind: None,
            target_reps: None,
            target_seconds: dur,
            rep_tempo_sec: None,
            peak_hold_sec: None,
            set_index: None,
            total_sets: None,
            round_index: None,
            total_rounds: None,
            next_preview_title: None,
            next_preview_image: None,
            next_preview_equipment: None,
            instructions_zh: c.description_zh.clone(),
            breathing_cue_zh: c.breathing_cue_zh.clone(),
            safety_tip_zh: "伸展到「微緊但不刺痛」的程度即可，切勿彈震硬拉。".to_string(),
            is_downgraded: false,
            downgrade_to_id: None,
        });
        seq += 1;
    }

    steps
}

fn append_exercise_execution_steps(
    steps: &mut Vec<WorkoutStep>,
    seq: &mut usize,
    item: &PlannedExerciseItem,
    set_index: Option<u8>,
    total_sets: Option<u8>,
    round_index: Option<u8>,
    total_rounds: Option<u8>,
) {
    let ex = &item.exercise;
    let progress_subtitle = match (set_index, total_sets, round_index, total_rounds) {
        (Some(s), Some(ts), _, _) => format!("第 {} 組 / 共 {} 組", s, ts),
        (_, _, Some(r), Some(tr)) => format!("第 {} 輪 / 共 {} 輪", r, tr),
        _ => "主訓練".to_string(),
    };

    match ex.kind {
        ExerciseKind::IsometricHold => {
            let secs = item.target_seconds.unwrap_or(20);
            steps.push(WorkoutStep {
                step_id: format!("step_{:03}", *seq),
                phase: WorkoutPhase::Main,
                step_type: WorkoutStepType::ExerciseHold,
                exercise_id: Some(ex.id.clone()),
                routine_id: None,
                title_zh: ex.name_zh.clone(),
                subtitle_zh: format!("{}・靜態維持 {} 秒", progress_subtitle, secs),
                image_path: Some(ex.image_path.clone()),
                equipment_zh: Some(ex.equipment_zh.clone()),
                side_label: None,
                kind: Some(ex.kind),
                target_reps: None,
                target_seconds: secs,
                rep_tempo_sec: Some(ex.rep_tempo_sec),
                peak_hold_sec: Some(ex.peak_hold_sec),
                set_index,
                total_sets,
                round_index,
                total_rounds,
                next_preview_title: None,
                next_preview_image: None,
                next_preview_equipment: None,
                instructions_zh: ex.instructions_zh.clone(),
                breathing_cue_zh: ex.breathing_cue_zh.clone(),
                safety_tip_zh: ex.safety_tip_zh.clone(),
                is_downgraded: item.is_downgraded,
                downgrade_to_id: ex.downgrade_to_id.clone(),
            });
            *seq += 1;
        }
        ExerciseKind::UnilateralReps => {
            let reps = item.target_reps.unwrap_or(10);
            let dur = (reps as u16).saturating_mul(ex.rep_tempo_sec);
            // 左側
            steps.push(WorkoutStep {
                step_id: format!("step_{:03}", *seq),
                phase: WorkoutPhase::Main,
                step_type: WorkoutStepType::ExerciseRep,
                exercise_id: Some(ex.id.clone()),
                routine_id: None,
                title_zh: ex.name_zh.clone(),
                subtitle_zh: format!("{}・先做左側 {} 次", progress_subtitle, reps),
                image_path: Some(ex.image_path.clone()),
                equipment_zh: Some(ex.equipment_zh.clone()),
                side_label: Some("左側".to_string()),
                kind: Some(ex.kind),
                target_reps: Some(reps),
                target_seconds: dur,
                rep_tempo_sec: Some(ex.rep_tempo_sec),
                peak_hold_sec: Some(ex.peak_hold_sec),
                set_index,
                total_sets,
                round_index,
                total_rounds,
                next_preview_title: None,
                next_preview_image: None,
                next_preview_equipment: None,
                instructions_zh: ex.instructions_zh.clone(),
                breathing_cue_zh: ex.breathing_cue_zh.clone(),
                safety_tip_zh: ex.safety_tip_zh.clone(),
                is_downgraded: item.is_downgraded,
                downgrade_to_id: ex.downgrade_to_id.clone(),
            });
            *seq += 1;

            // 6 秒換邊緩衝提示（讓中高齡使用者從容站穩與扶椅換側）
            steps.push(WorkoutStep {
                step_id: format!("step_{:03}", *seq),
                phase: WorkoutPhase::Main,
                step_type: WorkoutStepType::SideSwitch,
                exercise_id: Some(ex.id.clone()),
                routine_id: None,
                title_zh: "換邊準備".to_string(),
                subtitle_zh: format!("{}・接下來換做右側 {} 次", progress_subtitle, reps),
                image_path: Some(ex.image_path.clone()),
                equipment_zh: Some(ex.equipment_zh.clone()),
                side_label: Some("準備換右側".to_string()),
                kind: Some(ex.kind),
                target_reps: None,
                target_seconds: 6,
                rep_tempo_sec: None,
                peak_hold_sec: None,
                set_index,
                total_sets,
                round_index,
                total_rounds,
                next_preview_title: Some(format!("{}（右側）", ex.name_zh)),
                next_preview_image: Some(ex.image_path.clone()),
                next_preview_equipment: Some(ex.equipment_zh.clone()),
                instructions_zh: "站穩或換邊就位，準備接著完成右側次數。".to_string(),
                breathing_cue_zh: "保持自然呼吸不憋氣".to_string(),
                safety_tip_zh: ex.safety_tip_zh.clone(),
                is_downgraded: item.is_downgraded,
                downgrade_to_id: ex.downgrade_to_id.clone(),
            });
            *seq += 1;

            // 右側
            steps.push(WorkoutStep {
                step_id: format!("step_{:03}", *seq),
                phase: WorkoutPhase::Main,
                step_type: WorkoutStepType::ExerciseRep,
                exercise_id: Some(ex.id.clone()),
                routine_id: None,
                title_zh: ex.name_zh.clone(),
                subtitle_zh: format!("{}・右側 {} 次", progress_subtitle, reps),
                image_path: Some(ex.image_path.clone()),
                equipment_zh: Some(ex.equipment_zh.clone()),
                side_label: Some("右側".to_string()),
                kind: Some(ex.kind),
                target_reps: Some(reps),
                target_seconds: dur,
                rep_tempo_sec: Some(ex.rep_tempo_sec),
                peak_hold_sec: Some(ex.peak_hold_sec),
                set_index,
                total_sets,
                round_index,
                total_rounds,
                next_preview_title: None,
                next_preview_image: None,
                next_preview_equipment: None,
                instructions_zh: ex.instructions_zh.clone(),
                breathing_cue_zh: ex.breathing_cue_zh.clone(),
                safety_tip_zh: ex.safety_tip_zh.clone(),
                is_downgraded: item.is_downgraded,
                downgrade_to_id: ex.downgrade_to_id.clone(),
            });
            *seq += 1;
        }
        ExerciseKind::BilateralReps | ExerciseKind::AlternatingReps => {
            let reps = item.target_reps.unwrap_or(10);
            let dur = (reps as u16).saturating_mul(ex.rep_tempo_sec);
            let side_label = if ex.kind == ExerciseKind::AlternatingReps {
                Some(format!("左右交替（共 {} 次）", reps))
            } else {
                None
            };
            steps.push(WorkoutStep {
                step_id: format!("step_{:03}", *seq),
                phase: WorkoutPhase::Main,
                step_type: WorkoutStepType::ExerciseRep,
                exercise_id: Some(ex.id.clone()),
                routine_id: None,
                title_zh: ex.name_zh.clone(),
                subtitle_zh: format!("{}・目標 {} 次", progress_subtitle, reps),
                image_path: Some(ex.image_path.clone()),
                equipment_zh: Some(ex.equipment_zh.clone()),
                side_label,
                kind: Some(ex.kind),
                target_reps: Some(reps),
                target_seconds: dur,
                rep_tempo_sec: Some(ex.rep_tempo_sec),
                peak_hold_sec: Some(ex.peak_hold_sec),
                set_index,
                total_sets,
                round_index,
                total_rounds,
                next_preview_title: None,
                next_preview_image: None,
                next_preview_equipment: None,
                instructions_zh: ex.instructions_zh.clone(),
                breathing_cue_zh: ex.breathing_cue_zh.clone(),
                safety_tip_zh: ex.safety_tip_zh.clone(),
                is_downgraded: item.is_downgraded,
                downgrade_to_id: ex.downgrade_to_id.clone(),
            });
            *seq += 1;
        }
    }
}

/// 篩選「today_iso 起近 N 天內」的關節不適紀錄
pub fn filter_recent_joint_feedback(
    feedback: &[JointFeedback],
    today_iso: &str,
    days_window: i64,
) -> Vec<JointFeedback> {
    let Some(today_days) = parse_iso_date_to_days(today_iso) else {
        return feedback.to_vec();
    };
    feedback
        .iter()
        .filter(|item| {
            if let Some(d) = parse_iso_date_to_days(&item.date_iso) {
                let diff = today_days - d;
                diff >= 0 && diff <= days_window
            } else {
                false
            }
        })
        .cloned()
        .collect()
}

/// 判斷西元年是否為閏年
fn is_leap_year(y: i64) -> bool {
    (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)
}

/// 取得該年月實際天數
fn days_in_month(y: i64, m: i64) -> i64 {
    match m {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => if is_leap_year(y) { 29 } else { 28 },
        _ => 0,
    }
}

/// 將 YYYY-MM-DD 轉為自 1970-01-01 起的整數天數（嚴格驗證年月日真實合法性）
pub fn parse_iso_date_to_days(date_iso: &str) -> Option<i64> {
    let parts: Vec<&str> = date_iso.trim().split('-').collect();
    if parts.len() != 3 || parts[0].len() != 4 || parts[1].len() != 2 || parts[2].len() != 2 {
        return None;
    }
    let y: i64 = parts[0].parse().ok()?;
    let m: i64 = parts[1].parse().ok()?;
    let d: i64 = parts[2].parse().ok()?;
    if !(1970..=2100).contains(&y) || !(1..=12).contains(&m) {
        return None;
    }
    let max_day = days_in_month(y, m);
    if !(1..=max_day).contains(&d) {
        return None;
    }
    Some(days_from_civil(y, m, d))
}

/// Howard Hinnant civil-from-days / days-from-civil 演算法
fn days_from_civil(y: i64, m: i64, d: i64) -> i64 {
    let y = y - if m <= 2 { 1 } else { 0 };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}

/// 取得該日期所屬的 ISO 週編號（以週一為每週起始）
pub fn iso_week_index(days_since_epoch: i64) -> i64 {
    // 1970-01-01 是星期四（偏移 +3 讓週一對齊整除 7）
    (days_since_epoch + 3).div_euclid(7)
}

#[allow(dead_code)]
fn _dedup_helper(_set: &mut HashSet<String>) {}

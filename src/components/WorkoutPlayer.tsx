import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Music,
  Pause,
  Play,
  Plus,
  ShieldAlert,
  SkipForward,
  Volume2,
  VolumeX,
  Wind,
  X,
} from "lucide-react";
import {
  JOINT_AREA_OPTIONS,
  type CompletedExerciseLog,
  type DayPlan,
  type Exercise,
  type JointArea,
  type UserPreferences,
  type WorkoutPhase,
  type WorkoutStep,
} from "../core/types";
import { coachVoice } from "../services/coachVoice";
import { BUILTIN_MUSIC_TRACKS } from "../core/builtinMusic";
import { metronomeAudio } from "../services/metronomeAudio";
import { musicPlayer, type MusicPlayerState } from "../services/musicPlayer";
import { wakeLock } from "../services/wakeLock";
import { AnimatedExerciseVisual } from "./AnimatedExerciseVisual";
import { localizeDayPlan, localizeWorkoutStep, useI18n } from "../i18n";

export interface StepCompletionRecord {
  exercise_id: string;
  name_zh: string;
  skipped: boolean;
  downgraded: boolean;
  isLeftUnilateral: boolean;
  isSideSwitch: boolean;
}

export interface WorkoutFinishPayload {
  durationSec: number;
  completedExercises: CompletedExerciseLog[];
  downgradedIds: string[];
  reportedJoints: JointArea[];
  playedSongTitle?: string;
  stepsSnapshot: WorkoutStep[];
  startedAt: number;
  stepResultsSnapshot: Record<string, StepCompletionRecord>;
}

interface WorkoutPlayerProps {
  dayPlan: DayPlan;
  initialSteps: WorkoutStep[];
  allExercises: Exercise[];
  preferences: UserPreferences;
  selectedFavoriteSong?: string;
  initialStepIndex?: number;
  initialStartedAt?: number;
  initialStepResults?: Record<string, StepCompletionRecord>;
  initialDowngradedIds?: string[];
  initialReportedJoints?: JointArea[];
  onFinishWorkout: (result: WorkoutFinishPayload) => void;
  onRecordJointDiscomfort: (
    area: JointArea,
    exerciseId: string | null,
    note: string
  ) => Promise<void>;
  onExit: () => void;
}

export const WorkoutPlayer: React.FC<WorkoutPlayerProps> = ({
  dayPlan,
  initialSteps,
  allExercises,
  preferences,
  selectedFavoriteSong,
  initialStepIndex = 0,
  initialStartedAt,
  initialStepResults,
  initialDowngradedIds,
  initialReportedJoints,
  onFinishWorkout,
  onRecordJointDiscomfort,
  onExit,
}) => {
  const { lang, t } = useI18n();
  const localizedPlan = useMemo(
    () => localizeDayPlan(dayPlan, lang),
    [dayPlan, lang]
  );
  const phaseBadge = (phase: WorkoutPhase): string => {
    switch (phase) {
      case "warmup":
        return t("phase_warmup");
      case "main":
        return t("phase_main");
      case "cooldown":
        return t("phase_cooldown");
    }
  };
  const clampedInitialIndex = Math.min(
    Math.max(0, initialStepIndex),
    Math.max(0, initialSteps.length - 1)
  );
  const [steps, setSteps] = useState<WorkoutStep[]>(initialSteps);
  const [currentIndex, setCurrentIndex] = useState(clampedInitialIndex);
  const [isPaused, setIsPaused] = useState(false);

  // 播放器本地語音與音效開關
  const [voiceOn, setVoiceOn] = useState(preferences.voice_enabled);
  const [soundOn, setSoundOn] = useState(preferences.metronome_enabled);

  // 動作視覺切換（動態示範 vs 手冊原圖）
  const [visualMode, setVisualMode] = useState<"animated" | "image">("animated");

  // 動作前 3-2-1 預備倒數
  const [prepCountdown, setPrepCountdown] = useState<number>(0);

  // 計時器與次數倒數狀態
  const [secondsLeft, setSecondsLeft] = useState<number>(
    initialSteps[clampedInitialIndex]?.target_seconds ?? 30
  );
  const [totalStepSeconds, setTotalStepSeconds] = useState<number>(
    initialSteps[clampedInitialIndex]?.target_seconds ?? 30
  );
  const [autoCountEnabled, setAutoCountEnabled] = useState(true);
  const [currentRepCount, setCurrentRepCount] = useState(0);
  const [repCountdownDisplay, setRepCountdownDisplay] = useState(true);

  // 本機音樂播放器狀態
  const [musicState, setMusicState] = useState<MusicPlayerState>(() =>
    musicPlayer.getState()
  );

  // 彈窗狀態
  const [showInstructions, setShowInstructions] = useState(false);
  const [showJointModal, setShowJointModal] = useState(false);
  const [selectedJoint, setSelectedJoint] = useState<JointArea>("knee");
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // 統計本次已完成與降階／略過紀錄（改為依 step_id 記錄，回上一步重做絕不重複累加）
  const startedAtRef = useRef<number>(initialStartedAt ?? Date.now());
  const halfwaySpokenRef = useRef<boolean>(false);
  const lastFiveSpokenRef = useRef<boolean>(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const lastAdvancedKeyRef = useRef<string | null>(null);
  const pausedBeforeModalRef = useRef<boolean>(false);
  const stepResultsRef = useRef<Record<string, StepCompletionRecord>>(
    initialStepResults ? { ...initialStepResults } : {}
  );
  const [downgradedIds, setDowngradedIds] = useState<string[]>(
    initialDowngradedIds ?? []
  );
  const [reportedJoints, setReportedJoints] = useState<JointArea[]>(
    initialReportedJoints ?? []
  );

  const rawCurrentStep = steps[currentIndex];
  const currentStep = useMemo(
    () =>
      rawCurrentStep
        ? localizeWorkoutStep(rawCurrentStep, lang, allExercises)
        : undefined,
    [rawCurrentStep, lang, allExercises]
  );

  // 訂閱本機音樂狀態
  useEffect(() => {
    return musicPlayer.subscribe(setMusicState);
  }, []);

  // 螢幕常亮啟用與清理
  useEffect(() => {
    metronomeAudio.unlock();
    void wakeLock.acquire();
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      void wakeLock.release();
      coachVoice.stop();
    };
  }, []);

  // 若偏好已指定預設內建／本機連結音樂且尚未播放，自動可於開練時一鍵啟播
  const activeLinkedTrack = useMemo(() => {
    const allTracks = [...BUILTIN_MUSIC_TRACKS, ...preferences.linked_tracks];
    if (!preferences.active_music_id) return allTracks[0] ?? null;
    return (
      allTracks.find((t) => t.id === preferences.active_music_id) ??
      allTracks[0] ??
      null
    );
  }, [preferences.active_music_id, preferences.linked_tracks]);

  // 切換本機配樂播放／暫停
  const handleToggleMusic = async () => {
    metronomeAudio.unlock();
    if (musicState.isPlaying) {
      musicPlayer.pause();
      return;
    }
    if (musicState.currentTrack) {
      await musicPlayer.playTrack(musicState.currentTrack);
    } else if (activeLinkedTrack) {
      await musicPlayer.playTrack(activeLinkedTrack);
    } else {
      musicPlayer.openPhoneMusicApp(selectedFavoriteSong);
    }
  };

  // 每進入新步驟時重設倒數／報數並決定是否啟動 3-2-1 預備倒數
  useEffect(() => {
    if (!currentStep) return;
    setSecondsLeft(currentStep.target_seconds);
    setTotalStepSeconds(Math.max(1, currentStep.target_seconds));
    setCurrentRepCount(0);
    halfwaySpokenRef.current = false;
    lastFiveSpokenRef.current = false;

    const needsPrep =
      currentStep.step_type === "exercise_rep" ||
      currentStep.step_type === "exercise_hold";

    if (needsPrep) {
      setPrepCountdown(3);
      const sideText = currentStep.side_label
        ? `, ${currentStep.side_label}`
        : "";
      const msg =
        currentStep.step_type === "exercise_hold"
          ? t("voice_prep_hold", {
              title: currentStep.title_zh,
              sec: currentStep.target_seconds,
            })
          : t("voice_prep_reps", {
              title: currentStep.title_zh,
              side: sideText,
              reps: currentStep.target_reps ?? 10,
            });
      coachVoice.speak(msg, voiceOn, preferences.voice_rate, true, lang);
      metronomeAudio.playCountdownTick(soundOn);
    } else {
      setPrepCountdown(0);
      if (currentStep.step_type === "side_switch") {
        metronomeAudio.playSideSwitch(soundOn);
        coachVoice.speak(
          t("voice_side_switch"),
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
      } else if (currentStep.step_type === "rest") {
        const nextText = currentStep.next_preview_title
          ? t("voice_rest_next", { next: currentStep.next_preview_title })
          : "";
        coachVoice.speak(
          `${t("voice_rest", { title: currentStep.title_zh })}${nextText}`,
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
      } else {
        coachVoice.speak(
          `${phaseBadge(currentStep.phase)}: ${currentStep.title_zh}, ${currentStep.target_seconds}s`,
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, currentStep?.step_id]);

  // 3-2-1 預備倒數計時器
  useEffect(() => {
    if (!currentStep || isPaused || prepCountdown <= 0) return;
    const timerId = window.setTimeout(() => {
      const next = prepCountdown - 1;
      setPrepCountdown(next);
      if (next > 0) {
        metronomeAudio.playCountdownTick(soundOn);
      } else {
        metronomeAudio.playStartGo(soundOn);
        coachVoice.speak(
          t("voice_go", { cue: currentStep.breathing_cue_zh }),
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
      }
    }, 1000);
    return () => window.clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prepCountdown, isPaused, currentStep?.step_id]);

  // 依步驟 ID 記錄完成或略過（可被覆寫或清除，避免回上一步時重複計數）
  const recordStepCompletion = (step: WorkoutStep, skipped: boolean) => {
    if (!step.exercise_id) return;
    const isLeftUnilateral =
      step.kind === "unilateral_reps" &&
      Boolean(
        rawCurrentStep?.side_label === "左側" ||
          step.side_label?.includes("左") ||
          step.side_label?.toLowerCase().includes("left")
      );
    stepResultsRef.current[step.step_id] = {
      exercise_id: step.exercise_id,
      name_zh: step.title_zh,
      skipped,
      downgraded: step.is_downgraded,
      isLeftUnilateral,
      isSideSwitch: step.step_type === "side_switch",
    };
  };

  // 由 stepResultsRef 彙算精準的動作完成清單
  const buildCompletedExercises = (
    stepList: WorkoutStep[]
  ): CompletedExerciseLog[] => {
    const order: string[] = [];
    const map: Record<string, CompletedExerciseLog> = {};
    for (const st of stepList) {
      const rec = stepResultsRef.current[st.step_id];
      if (!rec) continue;
      if (!map[rec.exercise_id]) {
        order.push(rec.exercise_id);
        map[rec.exercise_id] = {
          exercise_id: rec.exercise_id,
          name_zh: rec.name_zh,
          completed_sets: 0,
          was_downgraded: false,
          was_skipped: false,
        };
      }
      const entry = map[rec.exercise_id];
      const inc = !rec.skipped && !rec.isSideSwitch && !rec.isLeftUnilateral ? 1 : 0;
      entry.completed_sets += inc;
      entry.was_downgraded = entry.was_downgraded || rec.downgraded;
      entry.name_zh = rec.name_zh;
      if (rec.skipped && entry.completed_sets === 0) {
        entry.was_skipped = true;
      } else if (entry.completed_sets > 0) {
        entry.was_skipped = false;
      }
    }
    return order.map((id) => map[id]);
  };

  // 切換或離開步驟時清理自動前進計時器與重入鎖
  const clearAutoAdvanceTimer = () => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  // 嚴格逐格退回正前一個步驟（保留原本暫停狀態，避免誤解除暫停讓長輩措手不及）
  const goToPrevious = () => {
    if (currentIndex <= 0) return;
    clearAutoAdvanceTimer();
    lastAdvancedKeyRef.current = null;
    metronomeAudio.unlock();
    coachVoice.stop();
    const curStepId = steps[currentIndex]?.step_id;
    const prevStepId = steps[currentIndex - 1]?.step_id;
    if (curStepId) delete stepResultsRef.current[curStepId];
    if (prevStepId) delete stepResultsRef.current[prevStepId];
    setCurrentIndex((i) => Math.max(0, i - 1));
  };

  const advanceToNext = (skipped = false) => {
    if (!currentStep) return;
    const stepKey = `${currentIndex}:${currentStep.step_id}`;
    if (lastAdvancedKeyRef.current === stepKey) return;
    lastAdvancedKeyRef.current = stepKey;
    clearAutoAdvanceTimer();
    metronomeAudio.unlock();
    recordStepCompletion(currentStep, skipped);

    if (currentIndex + 1 >= steps.length) {
      metronomeAudio.playCompleteChord(soundOn);
      const nick = (preferences.user_nickname ?? "").trim();
      coachVoice.speak(
        nick
          ? t("voice_finish_all_named", { name: nick })
          : t("voice_finish_all"),
        voiceOn,
        preferences.voice_rate,
        true,
        lang
      );
      const durationSec = Math.round((Date.now() - startedAtRef.current) / 1000);
      const list = buildCompletedExercises(steps);
      onFinishWorkout({
        durationSec,
        completedExercises: list,
        downgradedIds,
        reportedJoints,
        playedSongTitle:
          musicState.currentTrack?.title ??
          activeLinkedTrack?.title ??
          (selectedFavoriteSong || undefined),
        stepsSnapshot: steps,
        startedAt: startedAtRef.current,
        stepResultsSnapshot: { ...stepResultsRef.current },
      });
      return;
    }

    setCurrentIndex((i) => i + 1);
  };

  // 每進入新步驟即解除重入鎖
  useEffect(() => {
    lastAdvancedKeyRef.current = null;
    clearAutoAdvanceTimer();
  }, [currentIndex, rawCurrentStep?.step_id]);

  // 倒數計時器（暖身 / 伸展 / 休息 / 換邊 / 靜態維持）
  useEffect(() => {
    if (!currentStep || isPaused || prepCountdown > 0) return;
    if (currentStep.step_type === "exercise_rep") return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (
            currentStep.step_type === "exercise_hold" ||
            currentStep.step_type === "warmup" ||
            currentStep.step_type === "cooldown"
          ) {
            metronomeAudio.playCompleteChord(soundOn);
          }
          clearAutoAdvanceTimer();
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            autoAdvanceTimerRef.current = null;
            advanceToNext(false);
          }, 150);
          return 0;
        }
        const nextVal = prev - 1;
        const halfway = Math.floor(totalStepSeconds / 2);

        // 暖身與緩和階段啟用柔和規律節拍（避免與最後 5 秒強提示音衝突）
        if (currentStep.step_type === "warmup" && nextVal > 5) {
          if (currentStep.routine_id === "warmup_march") {
            metronomeAudio.playGentlePulse(soundOn, nextVal % 2 === 0);
          } else if (nextVal % 2 === 0) {
            metronomeAudio.playGentlePulse(soundOn, nextVal % 4 === 0);
          }
        } else if (
          currentStep.step_type === "cooldown" &&
          nextVal > 5 &&
          nextVal % 3 === 0
        ) {
          metronomeAudio.playGentlePulse(soundOn, nextVal % 6 === 0);
        }

        if (
          currentStep.step_type === "exercise_hold" &&
          totalStepSeconds >= 12 &&
          nextVal === halfway &&
          !halfwaySpokenRef.current
        ) {
          halfwaySpokenRef.current = true;
          coachVoice.speak(
            t("voice_halfway"),
            voiceOn,
            preferences.voice_rate,
            false,
            lang
          );
        } else if (
          (currentStep.step_type === "exercise_hold" ||
            currentStep.step_type === "warmup" ||
            currentStep.step_type === "cooldown") &&
          nextVal === 5 &&
          !lastFiveSpokenRef.current
        ) {
          lastFiveSpokenRef.current = true;
          metronomeAudio.playCountdownTick(soundOn);
          coachVoice.speak(
            t("voice_last_5"),
            voiceOn,
            preferences.voice_rate,
            true,
            lang
          );
        } else if (nextVal <= 3 && nextVal >= 1) {
          metronomeAudio.playCountdownTick(soundOn);
          if (currentStep.step_type !== "side_switch") {
            coachVoice.speak(
              String(nextVal),
              voiceOn,
              preferences.voice_rate,
              true,
              lang
            );
          }
        }
        return nextVal;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep?.step_id, isPaused, prepCountdown, soundOn, voiceOn, totalStepSeconds]);

  // 次數型動作：語音自動數拍跟練引擎（預備倒數歸零後開始）
  useEffect(() => {
    if (!currentStep || isPaused || prepCountdown > 0) return;
    if (currentStep.step_type !== "exercise_rep" || !autoCountEnabled) return;

    const targetReps = currentStep.target_reps ?? 10;
    const tempoMs = Math.max(2500, (currentStep.rep_tempo_sec ?? 4) * 1000);
    const holdSec = currentStep.peak_hold_sec ?? 0;

    let rep = currentRepCount;
    const intervalId = window.setInterval(() => {
      rep += 1;
      if (rep > targetReps) {
        window.clearInterval(intervalId);
        metronomeAudio.playCompleteChord(soundOn);
        coachVoice.speak(
          t("voice_set_complete"),
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
        return;
      }
      setCurrentRepCount(rep);
      metronomeAudio.playBeat(soundOn);

      const remaining = targetReps - rep;
      if (remaining === 3 && targetReps >= 6) {
        coachVoice.speak(
          t("voice_rep_last3", { rep }),
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
      } else {
        const holdCue = holdSec > 0 ? t("voice_rep_hold") : "";
        const breatheWord = rep % 2 === 1 ? t("voice_rep_exhale") : "";
        coachVoice.speak(
          `${rep}${holdCue}${breatheWord}`,
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
      }

      if (holdSec > 0) {
        window.setTimeout(() => {
          metronomeAudio.playHoldCue(soundOn);
        }, Math.floor(tempoMs * 0.45));
      }
    }, tempoMs);

    return () => window.clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentStep?.step_id,
    isPaused,
    prepCountdown,
    autoCountEnabled,
    soundOn,
    voiceOn,
  ]);

  // 處理「關節微不適」即時退回基礎保護版或略過
  const handleJointAction = async (mode: "downgrade" | "skip") => {
    if (!currentStep) return;
    const exId = currentStep.exercise_id;
    await onRecordJointDiscomfort(
      selectedJoint,
      exId,
      mode === "downgrade"
        ? t("player_joint_downgrade")
        : t("player_joint_skip")
    );
    setReportedJoints((prev) =>
      prev.includes(selectedJoint) ? prev : [...prev, selectedJoint]
    );
    setShowJointModal(false);

    if (mode === "downgrade" && currentStep.downgrade_to_id) {
      const safeEx = allExercises.find(
        (e) => e.id === currentStep.downgrade_to_id
      );
      if (safeEx && exId) {
        setDowngradedIds((prev) =>
          prev.includes(safeEx.id) ? prev : [...prev, safeEx.id]
        );
        setSteps((prevSteps) =>
          prevSteps.map((st, idx) => {
            if (idx < currentIndex || st.exercise_id !== exId) return st;
            if (st.step_type === "side_switch") {
              return {
                ...st,
                step_id: `${st.step_id}_safe`,
                exercise_id: safeEx.id,
                image_path: safeEx.image_path,
                equipment_zh: safeEx.equipment_zh,
                is_downgraded: true,
                downgrade_to_id: null,
              };
            }
            const isHold = safeEx.kind === "isometric_hold";
            return {
              ...st,
              step_id: `${st.step_id}_safe`,
              step_type: isHold ? "exercise_hold" : "exercise_rep",
              exercise_id: safeEx.id,
              title_zh: `${safeEx.name_zh}（保護版）`,
              image_path: safeEx.image_path,
              equipment_zh: safeEx.equipment_zh,
              kind: safeEx.kind,
              target_reps: isHold ? null : 8,
              target_seconds: isHold ? 15 : 8 * safeEx.rep_tempo_sec,
              rep_tempo_sec: safeEx.rep_tempo_sec,
              peak_hold_sec: safeEx.peak_hold_sec,
              instructions_zh: safeEx.instructions_zh,
              breathing_cue_zh: safeEx.breathing_cue_zh,
              safety_tip_zh: safeEx.safety_tip_zh,
              is_downgraded: true,
              downgrade_to_id: null,
            };
          })
        );
        // 降階後立即重置計時／次數並解除暫停，避免卡住
        clearAutoAdvanceTimer();
        lastAdvancedKeyRef.current = null;
        setCurrentRepCount(0);
        setPrepCountdown(3);
        setIsPaused(false);
        coachVoice.speak(
          t("voice_switched_safe", { name: safeEx.name_zh }),
          voiceOn,
          preferences.voice_rate,
          true,
          lang
        );
        return;
      }
    }

    // 略過動作時一併解除暫停，並移除後續同動作所有剩餘組數與多餘休息步
    clearAutoAdvanceTimer();
    lastAdvancedKeyRef.current = null;
    setIsPaused(false);
    if (exId) {
      recordStepCompletion(currentStep, true);
      const remainingRaw = steps
        .slice(currentIndex + 1)
        .filter((st) => st.exercise_id !== exId);
      const cleaned: WorkoutStep[] = [];
      for (const st of remainingRaw) {
        if (st.step_type === "rest") {
          if (cleaned.length === 0) continue;
          if (cleaned[cleaned.length - 1].step_type === "rest") continue;
        }
        if (
          st.phase === "cooldown" &&
          cleaned.length > 0 &&
          cleaned[cleaned.length - 1].step_type === "rest"
        ) {
          cleaned.pop();
        }
        cleaned.push(st);
      }
      if (cleaned.length === 0) {
        advanceToNext(true);
      } else {
        setSteps([...steps.slice(0, currentIndex + 1), ...cleaned]);
        setCurrentIndex(currentIndex + 1);
      }
    } else {
      advanceToNext(true);
    }
  };

  const progressPct = useMemo(() => {
    if (steps.length === 0) return 0;
    return Math.round(((currentIndex + 1) / steps.length) * 100);
  }, [currentIndex, steps.length]);

  if (!currentStep) {
    return null;
  }

  const isRest = currentStep.step_type === "rest";
  const isRep = currentStep.step_type === "exercise_rep";
  const isHoldOrTimer = !isRep;
  const targetReps = currentStep.target_reps ?? 10;
  const remainingReps = Math.max(0, targetReps - currentRepCount);
  const estRemainingSec =
    remainingReps * Math.max(3, currentStep.rep_tempo_sec ?? 4);

  // SVG 圓環倒數進度計算（週長 C = 2 * pi * 36 ≈ 226.19）
  const ringCircumference = 226.19;
  const ringProgress = isRep
    ? remainingReps / Math.max(1, targetReps)
    : secondsLeft / Math.max(1, totalStepSeconds);
  const ringDashOffset =
    ringCircumference * (1 - Math.min(1, Math.max(0, ringProgress)));

  const hasMusicLink = Boolean(musicState.currentTrack || activeLinkedTrack);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#FAF7F0] text-[#242926]">
      <div className="mx-auto flex h-full w-full max-w-md flex-col px-3 pt-3 pb-3 overflow-x-clip">
        {/* 頂部進度與音訊／配樂控制列 */}
        <header className="flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => {
              pausedBeforeModalRef.current = isPaused;
              setIsPaused(true);
              setShowExitConfirm(true);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white border border-[#E2DAC8] text-[#242926] shrink-0"
            aria-label={t("player_exit_leave")}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex-1 text-center min-w-0 px-0.5">
            <span className="inline-block max-w-full truncate rounded-full bg-[#E3EEE8] px-2 py-0.5 text-[11px] font-bold text-[#27493C]">
              {phaseBadge(currentStep.phase)}・{currentIndex + 1}/{steps.length}
            </span>
            <p className="text-[11px] font-medium text-[#555E58] truncate mt-0.5">
              {localizedPlan.theme_zh}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleToggleMusic}
              className={`flex h-10 min-w-[40px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 text-[10px] font-bold leading-none whitespace-nowrap ${
                musicState.isPlaying
                  ? "bg-[#B85A3A] text-white border-transparent"
                  : "bg-white text-[#555E58] border-[#E2DAC8]"
              }`}
              title={hasMusicLink ? t("music_play") : t("music_open_app")}
            >
              <Music className="w-3.5 h-3.5 shrink-0" />
              <span>{t("player_music_btn")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                metronomeAudio.unlock();
                const next = !voiceOn;
                setVoiceOn(next);
                if (!next) coachVoice.stop();
              }}
              className={`flex h-10 min-w-[40px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 text-[10px] font-bold leading-none whitespace-nowrap ${
                voiceOn
                  ? "bg-[#3D6B59] text-white border-transparent"
                  : "bg-white text-[#555E58] border-[#E2DAC8]"
              }`}
              aria-label={t("player_voice_btn")}
            >
              {voiceOn ? (
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t("player_voice_btn")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                metronomeAudio.unlock();
                setSoundOn((s) => !s);
              }}
              aria-pressed={soundOn}
              aria-label={t("player_sound_btn")}
              className={`flex h-10 min-w-[40px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 text-[10px] font-bold leading-none whitespace-nowrap transition ${
                soundOn
                  ? "bg-[#3D6B59] text-white border-transparent shadow-sm"
                  : "bg-white text-[#555E58] border-[#E2DAC8]"
              }`}
            >
              {soundOn ? (
                <Bell className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <BellOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t("player_sound_btn")}</span>
            </button>
          </div>
        </header>

        {/* 頂部進度條 */}
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6DEC8]">
          <div
            className="h-full rounded-full bg-[#3D6B59] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* 中央主視覺內容 */}
        <main className="mt-2 flex-1 overflow-y-auto space-y-2">
          {isRest ? (
            /* 組間／輪間休息預告卡 */
            <div className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm text-center space-y-3">
              <p className="text-sm font-bold text-[#3D6B59]">
                {currentStep.subtitle_zh}
              </p>
              <h2 className="text-2xl font-extrabold text-[#242926]">
                {currentStep.title_zh}
              </h2>

              <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
                <svg className="h-32 w-32 -rotate-90" viewBox="0 0 88 88">
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke="#E3EEE8"
                    strokeWidth="7"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke="#3D6B59"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-black tabular-nums text-[#3D6B59]">
                    {secondsLeft}
                  </span>
                  <span className="text-xs font-bold text-[#555E58]">
                    {t("player_rest_sec_suffix")}
                  </span>
                </div>
              </div>

              {currentStep.next_preview_title && (
                <div className="rounded-2xl bg-[#FAF7F0] p-3 border border-[#E2DAC8] text-left">
                  <p className="text-xs font-bold text-[#555E58]">
                    {t("player_next_preview")}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3">
                    {currentStep.next_preview_image && (
                      <img
                        src={currentStep.next_preview_image}
                        alt={currentStep.next_preview_title}
                        className="w-24 h-14 object-contain rounded-xl bg-white border border-[#E2DAC8] shrink-0"
                      />
                    )}
                    <div>
                      <p className="text-base font-extrabold text-[#242926]">
                        {currentStep.next_preview_title}
                      </p>
                      {currentStep.next_preview_equipment && (
                        <p className="text-xs font-medium text-[#555E58]">
                          {t("player_need_prefix")}
                          {currentStep.next_preview_equipment}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 兩層式樂齡操作鈕：主操作滿版大按鈕 ＋ 次操作 2 欄均分 */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => advanceToNext(false)}
                  className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-extrabold text-base px-4 flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>{t("player_ready_next")}</span>
                  <ChevronRight className="w-5 h-5 shrink-0" />
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={goToPrevious}
                    disabled={currentIndex === 0}
                    className="min-h-[46px] rounded-2xl bg-[#FAF7F0] border border-[#E2DAC8] px-2.5 font-bold text-sm flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                    <span>{t("player_prev_step")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSecondsLeft((s) => s + 15);
                      setTotalStepSeconds((t) => t + 15);
                    }}
                    className="min-h-[46px] rounded-2xl bg-[#FAF7F0] border border-[#E2DAC8] px-2.5 font-bold text-sm flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>{t("player_rest_add15")}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* 暖身 / 動作執行 / 換邊 / 伸展 */
            <div className="rounded-3xl bg-white p-3.5 border border-[#E2DAC8] shadow-sm space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#3D6B59]">
                    {currentStep.subtitle_zh}
                  </p>
                  <h2 className="text-xl font-extrabold text-[#242926] mt-0.5 leading-tight">
                    {currentStep.title_zh}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {currentStep.image_path && currentStep.image_path.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setVisualMode((m) =>
                          m === "animated" ? "image" : "animated"
                        )
                      }
                      className="rounded-xl bg-[#E3EEE8] px-2.5 py-1.5 text-xs font-bold text-[#27493C]"
                    >
                      {visualMode === "animated"
                        ? t("player_see_image")
                        : t("player_see_anim")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      pausedBeforeModalRef.current = isPaused;
                      setIsPaused(true);
                      setShowInstructions(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#FAF7F0] border border-[#E2DAC8] px-2.5 py-1.5 text-xs font-bold text-[#242926]"
                  >
                    <Info className="w-4 h-4 text-[#3D6B59]" />
                    {t("player_tips_btn")}
                  </button>
                </div>
              </div>

              {currentStep.side_label && (
                <div className="rounded-xl bg-[#F7E5DE] px-3 py-1 text-center text-sm font-extrabold text-[#943E22]">
                  {t("player_doing_prefix")}
                  {currentStep.side_label}
                </div>
              )}

              {/* 動態示範 / 手冊原圖切換區域 */}
              {visualMode === "animated" || !currentStep.image_path ? (
                <AnimatedExerciseVisual
                  exerciseId={currentStep.exercise_id}
                  routineId={currentStep.routine_id}
                  stepType={currentStep.step_type}
                  tier={dayPlan.tier}
                  sideLabel={currentStep.side_label}
                  paused={isPaused || prepCountdown > 0}
                  tempoSec={currentStep.rep_tempo_sec ?? 3.5}
                />
              ) : (
                <div className="rounded-2xl bg-[#FAF7F0] p-1.5 border border-[#EFE9DA] flex justify-center">
                  <img
                    src={currentStep.image_path}
                    alt={currentStep.title_zh}
                    className="max-h-32 w-auto object-contain rounded-xl"
                  />
                </div>
              )}

              {/* 呼吸引導呼吸球 */}
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#E3EEE8]/75 px-3 py-2">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                  <span className="animate-breathe absolute inset-0 rounded-full bg-[#3D6B59]/25" />
                  <Wind className="relative w-4 h-4 text-[#3D6B59]" />
                </div>
                <div className="text-xs leading-snug">
                  <p className="font-bold text-[#27493C]">
                    {t("player_breathe_title")}
                  </p>
                  <p className="text-[#242926]">{currentStep.breathing_cue_zh}</p>
                </div>
              </div>

              {/* 動作前 3-2-1 預備倒數或正式倒數計時面板 */}
              {prepCountdown > 0 ? (
                <div className="rounded-2xl bg-[#FFF6EC] p-3.5 border border-[#E8B888] text-center space-y-2">
                  <p className="text-sm font-extrabold text-[#943E22]">
                    {t("player_prep_title")}
                  </p>
                  <div className="text-5xl font-black text-[#B85A3A] tabular-nums">
                    {prepCountdown}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={goToPrevious}
                      disabled={currentIndex === 0}
                      className="min-h-[46px] rounded-2xl bg-white border border-[#E2DAC8] px-2.5 py-2 text-sm font-bold text-[#242926] flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
                    >
                      <ChevronLeft className="w-4 h-4 shrink-0" />
                      <span>{t("player_prev_step")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        metronomeAudio.playStartGo(soundOn);
                        setPrepCountdown(0);
                      }}
                      className="min-h-[46px] rounded-2xl bg-[#B85A3A] px-2.5 py-2 text-sm font-bold text-white whitespace-nowrap"
                    >
                      {t("player_start_now")}
                    </button>
                  </div>
                </div>
              ) : isRep ? (
                <div className="rounded-2xl bg-[#FAF7F0] p-3 border border-[#E2DAC8] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setRepCountdownDisplay((d) => !d)}
                      className="font-bold text-[#3D6B59] underline"
                    >
                      {repCountdownDisplay
                        ? t("player_mode_countdown")
                        : t("player_mode_cumulative")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoCountEnabled((v) => !v)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-bold border ${
                        autoCountEnabled
                          ? "bg-[#3D6B59] text-white border-transparent"
                          : "bg-white text-[#555E58] border-[#E2DAC8]"
                      }`}
                    >
                      {autoCountEnabled
                        ? t("player_autocount_on")
                        : t("player_autocount_off")}
                    </button>
                  </div>

                  {/* 圓環倒數進度 + 剩餘次數／秒數 */}
                  <div className="flex items-center justify-center gap-4">
                    <div className="relative flex h-20 w-20 items-center justify-center shrink-0">
                      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 88 88">
                        <circle
                          cx="44"
                          cy="44"
                          r="36"
                          fill="none"
                          stroke="#E3EEE8"
                          strokeWidth="7"
                        />
                        <circle
                          cx="44"
                          cy="44"
                          r="36"
                          fill="none"
                          stroke={remainingReps <= 3 ? "#B85A3A" : "#3D6B59"}
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringDashOffset}
                        />
                      </svg>
                      <span className="absolute text-2xl font-black tabular-nums text-[#3D6B59]">
                        {repCountdownDisplay ? remainingReps : currentRepCount}
                      </span>
                    </div>
                    <div className="text-left">
                      <p className="text-xl font-black text-[#242926]">
                        {repCountdownDisplay
                          ? t("player_reps_left", { n: remainingReps })
                          : t("player_reps_done", {
                              done: currentRepCount,
                              total: targetReps,
                            })}
                      </p>
                      <p className="text-xs font-bold text-[#555E58]">
                        {remainingReps === 0
                          ? t("player_set_finished")
                          : t("player_est_sec", { n: estRemainingSec })}
                      </p>
                    </div>
                  </div>

                  {/* 兩層式樂齡操作鈕：主操作滿版大按鈕 ＋ 次操作 2 欄均分 */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => advanceToNext(false)}
                      className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-extrabold text-base px-4 flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Check className="w-5 h-5 shrink-0" />
                      <span>{t("player_set_done_btn")}</span>
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={goToPrevious}
                        disabled={currentIndex === 0}
                        className="min-h-[46px] rounded-2xl bg-white border border-[#E2DAC8] px-2.5 font-bold text-sm flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
                      >
                        <ChevronLeft className="w-4 h-4 shrink-0" />
                        <span>{t("player_prev_step")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPaused((p) => !p)}
                        className="min-h-[46px] rounded-2xl bg-white border border-[#E2DAC8] px-2.5 font-bold text-sm flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        {isPaused ? (
                          <>
                            <Play className="w-4 h-4 shrink-0" />{" "}
                            <span>{t("player_resume")}</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-4 h-4 shrink-0" />{" "}
                            <span>{t("player_pause")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                isHoldOrTimer && (
                  <div className="rounded-2xl bg-[#FAF7F0] p-3 border border-[#E2DAC8] text-center space-y-2">
                    <div className="flex items-center justify-center gap-4">
                      <div className="relative flex h-20 w-20 items-center justify-center shrink-0">
                        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 88 88">
                          <circle
                            cx="44"
                            cy="44"
                            r="36"
                            fill="none"
                            stroke="#E3EEE8"
                            strokeWidth="7"
                          />
                          <circle
                            cx="44"
                            cy="44"
                            r="36"
                            fill="none"
                            stroke={secondsLeft <= 5 ? "#B85A3A" : "#3D6B59"}
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={ringCircumference}
                            strokeDashoffset={ringDashOffset}
                          />
                        </svg>
                        <span className="absolute text-2xl font-black tabular-nums text-[#3D6B59]">
                          {secondsLeft}
                        </span>
                      </div>
                      <div className="text-left">
                        <p className="text-xl font-black text-[#242926]">
                          {t("player_countdown_secs", { n: secondsLeft })}
                        </p>
                        <p className="text-xs font-bold text-[#555E58]">
                          {secondsLeft <= 5
                            ? t("player_last_5_hint")
                            : t("player_hold_hint")}
                        </p>
                        {currentStep.step_type === "exercise_hold" && (
                          <button
                            type="button"
                            onClick={() => {
                              setSecondsLeft((s) => s + 10);
                              setTotalStepSeconds((stepSec) => stepSec + 10);
                            }}
                            className="mt-1 rounded-lg bg-[#E3EEE8] px-2.5 py-0.5 text-xs font-bold text-[#27493C]"
                          >
                            {t("player_add10")}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 兩層式樂齡操作鈕：主操作滿版大按鈕 ＋ 次操作 2 欄均分 */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => advanceToNext(false)}
                        className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-extrabold text-base px-4 flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <SkipForward className="w-5 h-5 shrink-0" />
                        <span>{t("player_next_step")}</span>
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={goToPrevious}
                          disabled={currentIndex === 0}
                          className="min-h-[46px] rounded-2xl bg-white border border-[#E2DAC8] px-2.5 font-bold text-sm flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
                        >
                          <ChevronLeft className="w-4 h-4 shrink-0" />
                          <span>{t("player_prev_step")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsPaused((p) => !p)}
                          className="min-h-[46px] rounded-2xl bg-white border border-[#E2DAC8] px-2.5 font-bold text-sm flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          {isPaused ? (
                            <>
                              <Play className="w-4 h-4 shrink-0" />{" "}
                              <span>{t("player_resume_timer")}</span>
                            </>
                          ) : (
                            <>
                              <Pause className="w-4 h-4 shrink-0" />{" "}
                              <span>{t("player_pause")}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </main>

        {/* 底部常駐安全防護列 */}
        {currentStep.phase === "main" && !isRest && (
          <footer className="pt-2">
            <button
              type="button"
              onClick={() => {
                pausedBeforeModalRef.current = isPaused;
                setIsPaused(true);
                setShowJointModal(true);
              }}
              className="btn-senior w-full rounded-2xl bg-[#FFF6EC] border border-[#E8B888] text-[#7C3419] font-bold text-base flex items-center justify-center gap-2"
            >
              <ShieldAlert className="w-5 h-5 text-[#B85A3A]" />
              {t("player_joint_btn")}
            </button>
          </footer>
        )}
      </div>

      {/* 動作要領與安全提醒抽屜 */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-[#242926]">
                {t("player_tips_title", { name: currentStep.title_zh })}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowInstructions(false);
                  setIsPaused(pausedBeforeModalRef.current);
                }}
                className="p-2 rounded-xl bg-[#FAF7F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-base leading-relaxed text-[#242926]">
              {currentStep.instructions_zh}
            </p>
            <div className="rounded-2xl bg-[#FFF6EC] p-3.5 text-sm text-[#7C3419]">
              <strong>{t("player_safety_prefix")}</strong>
              {currentStep.safety_tip_zh}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowInstructions(false);
                setIsPaused(pausedBeforeModalRef.current);
              }}
              className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-bold text-base"
            >
              {t("player_tips_ok")}
            </button>
          </div>
        </div>
      )}

      {/* 關節不適安全保護面板 */}
      {showJointModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF7F0] p-5 space-y-4 shadow-2xl border border-[#E2DAC8]">
            <h3 className="text-xl font-extrabold text-[#242926]">
              {t("player_joint_modal_title")}
            </h3>
            <p className="text-sm text-[#555E58]">
              {currentStep.downgrade_to_id
                ? t("player_joint_modal_desc")
                : t("player_joint_modal_desc_basic")}
            </p>
            <div className="flex flex-wrap gap-2">
              {JOINT_AREA_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedJoint(opt.value)}
                  className={`px-4 py-2.5 rounded-2xl font-bold text-sm border ${
                    selectedJoint === opt.value
                      ? "bg-[#B85A3A] text-white border-transparent"
                      : "bg-white text-[#242926] border-[#E2DAC8]"
                  }`}
                >
                  {t(`joint_${opt.value}`)}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 pt-1">
              {currentStep.downgrade_to_id && (
                <button
                  type="button"
                  onClick={() => handleJointAction("downgrade")}
                  className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-bold text-base"
                >
                  {t("player_joint_downgrade")}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleJointAction("skip")}
                className="btn-senior w-full rounded-2xl bg-[#B85A3A] text-white font-bold text-base"
              >
                {t("player_joint_skip")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowJointModal(false);
                  setIsPaused(pausedBeforeModalRef.current);
                }}
                className="btn-senior w-full rounded-2xl bg-white border border-[#E2DAC8] text-[#242926] font-bold text-base"
              >
                {t("player_joint_continue")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 防誤觸結束確認 */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 space-y-4 shadow-2xl">
            <h3 className="text-xl font-extrabold text-[#242926]">
              {t("player_exit_title")}
            </h3>
            <p className="text-sm text-[#555E58]">{t("player_exit_desc")}</p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  setIsPaused(pausedBeforeModalRef.current);
                }}
                className="btn-senior flex-1 rounded-2xl bg-[#3D6B59] text-white font-bold text-base"
              >
                {t("player_exit_stay")}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="btn-senior flex-1 rounded-2xl bg-[#F3EFE4] text-[#242926] font-bold text-base"
              >
                {t("player_exit_leave")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

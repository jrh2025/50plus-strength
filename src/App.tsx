import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, CalendarDays, Dumbbell, Settings } from "lucide-react";
import {
  DEFAULT_PREFERENCES,
  formatLocalDateIso,
  getTodayDayOfWeek,
  type DayOfWeek,
  type DayPlan,
  type DifficultyTier,
  type Exercise,
  type JointArea,
  type JointFeedback,
  type LinkedMusicTrack,
  type ProgressStats,
  type UserPreferences,
  type WorkoutLog,
  type WorkoutStep,
} from "./core/types";
import {
  buildDayPlan,
  compileWorkoutSteps,
  computeProgressStats,
  fetchAllExercises,
} from "./core/wasmBridge";
import { musicPlayer } from "./services/musicPlayer";
import { BUILTIN_MUSIC_TRACKS } from "./core/builtinMusic";
import { storage } from "./storage";
import { TodayView } from "./components/TodayView";
import {
  WorkoutPlayer,
  type StepCompletionRecord,
  type WorkoutFinishPayload,
} from "./components/WorkoutPlayer";
import { PostWorkoutModal } from "./components/PostWorkoutModal";
import { HistoryView } from "./components/HistoryView";
import { LibraryView } from "./components/LibraryView";
import { SettingsView } from "./components/SettingsView";
import { I18nProvider, normalizeLanguage, type AppLanguage } from "./i18n";
import { translateUi } from "./i18n/ui";

type TabId = "today" | "history" | "library" | "settings";

export function App() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("today");

  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [isPersisted, setIsPersisted] = useState(false);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [jointFeedback, setJointFeedback] = useState<JointFeedback[]>([]);
  const [stats, setStats] = useState<ProgressStats | null>(null);

  // 今日課表控制狀態
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() =>
    getTodayDayOfWeek()
  );
  const [quickMode, setQuickMode] = useState(false);
  const [exerciseOverrides, setExerciseOverrides] = useState<
    Record<string, string>
  >({});
  const [dayPlan, setDayPlan] = useState<DayPlan | null>(null);

  // 跟練與完工狀態
  const [selectedFavoriteSong, setSelectedFavoriteSong] = useState<string>("");
  const [playerSteps, setPlayerSteps] = useState<WorkoutStep[] | null>(null);
  const [playerResumeState, setPlayerResumeState] = useState<{
    stepIndex: number;
    startedAt: number;
    stepResults: Record<string, StepCompletionRecord>;
    downgradedIds: string[];
    reportedJoints: JointArea[];
  } | null>(null);
  const [postModalData, setPostModalData] = useState<WorkoutFinishPayload | null>(
    null
  );

  const lang = normalizeLanguage(preferences.language);

  // 同步 HTML 字體倍率與語言屬性
  useEffect(() => {
    document.documentElement.setAttribute(
      "data-font-scale",
      preferences.font_scale
    );
  }, [preferences.font_scale]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = translateUi(lang, "app_full_title");
  }, [lang]);

  useEffect(() => {
    if (!selectedFavoriteSong) {
      const allTracks = [...BUILTIN_MUSIC_TRACKS, ...preferences.linked_tracks];
      const activeTrack = allTracks.find(
        (tr) => tr.id === preferences.active_music_id
      );
      const fallback =
        activeTrack?.title ||
        preferences.favorite_songs[0] ||
        BUILTIN_MUSIC_TRACKS[0]?.title ||
        "";
      if (fallback) {
        setSelectedFavoriteSong(fallback);
      }
    }
  }, [
    selectedFavoriteSong,
    preferences.active_music_id,
    preferences.linked_tracks,
    preferences.favorite_songs,
  ]);

  const reloadAllData = useCallback(async () => {
    await storage.init();
    const [persisted, prefs, savedLogs, savedJoints, exercises] =
      await Promise.all([
        storage.requestPersistence(),
        storage.getPreferences(),
        storage.getWorkoutLogs(),
        storage.getJointFeedback(),
        fetchAllExercises(),
      ]);

    setIsPersisted(persisted);
    setPreferences(prefs);
    setLogs(savedLogs);
    setJointFeedback(savedJoints);
    setAllExercises(exercises);

    const todayIso = formatLocalDateIso();
    const computedStats = await computeProgressStats(
      savedLogs,
      savedJoints,
      todayIso
    );
    setStats(computedStats);
  }, []);

  useEffect(() => {
    reloadAllData()
      .then(() => setReady(true))
      .catch((err) => {
        console.error(err);
        setInitError(String(err));
      });
  }, [reloadAllData]);

  // 當選項或關節紀錄變動時，透過 Rust WASM 重新產生今日課表計畫（防止快速切換競態覆蓋）
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const todayIso = formatLocalDateIso();
    buildDayPlan({
      tier: preferences.tier,
      day: selectedDay,
      quick_mode: quickMode,
      onboarding_two_week_mode: preferences.onboarding_two_week_mode,
      exercise_overrides: exerciseOverrides,
      recent_joint_feedback: jointFeedback,
      today_iso: todayIso,
    })
      .then((plan) => {
        if (!cancelled) setDayPlan(plan);
      })
      .catch((err) => console.error("建立課表失敗:", err));
    return () => {
      cancelled = true;
    };
  }, [
    ready,
    preferences.tier,
    preferences.onboarding_two_week_mode,
    selectedDay,
    quickMode,
    exerciseOverrides,
    jointFeedback,
  ]);

  // 每次切換星期或階段時重設暫時覆蓋
  const handleSelectDay = (day: DayOfWeek) => {
    setSelectedDay(day);
    setExerciseOverrides({});
  };

  const handleChangeTier = async (tier: DifficultyTier) => {
    const next = { ...preferences, tier };
    setPreferences(next);
    setExerciseOverrides({});
    await storage.savePreferences(next);
  };

  const handleChangeLanguage = async (nextLang: AppLanguage) => {
    const next = { ...preferences, language: nextLang };
    setPreferences(next);
    await storage.savePreferences(next);
  };

  const handleSelectLinkedTrack = async (trackId: string) => {
    const next = { ...preferences, active_music_id: trackId };
    setPreferences(next);
    await storage.savePreferences(next);
  };

  const handleUpdatePreferences = async (next: UserPreferences) => {
    setPreferences(next);
    await storage.savePreferences(next);
  };

  const handleOverrideExercise = (origId: string, nextId: string) => {
    setExerciseOverrides((prev) => {
      const updated = { ...prev };
      if (nextId === origId) {
        delete updated[origId];
      } else {
        updated[origId] = nextId;
      }
      return updated;
    });
  };

  const handleApplyAllJointProtections = () => {
    if (!dayPlan) return;
    const nextOverrides: Record<string, string> = { ...exerciseOverrides };
    for (const s of dayPlan.joint_suggestions) {
      if (s.suggested_exercise_id === s.original_exercise_id) continue;
      const currentItem = dayPlan.items.find(
        (it) => it.original_exercise_id === s.original_exercise_id
      );
      if (currentItem && currentItem.exercise.id === s.suggested_exercise_id) {
        continue;
      }
      nextOverrides[s.original_exercise_id] = s.suggested_exercise_id;
    }
    setExerciseOverrides(nextOverrides);
  };

  const handleStartWorkout = async () => {
    if (!dayPlan) return;
    const steps = await compileWorkoutSteps(dayPlan);
    setPlayerSteps(steps);
  };

  const handleRecordJointDiscomfort = async (
    area: JointArea,
    exerciseId: string | null,
    note: string
  ) => {
    const entry: JointFeedback = {
      id: `jf_${Date.now()}`,
      date_iso: formatLocalDateIso(),
      area,
      severity: 1,
      exercise_id: exerciseId,
      note,
    };
    await storage.saveJointFeedback(entry);
    const updated = await storage.getJointFeedback();
    setJointFeedback(updated);
  };

  const handleSaveSimpleLog = async (log: WorkoutLog) => {
    await storage.saveWorkoutLog(log);
    if (log.song_title && !preferences.favorite_songs.includes(log.song_title)) {
      const nextPrefs = {
        ...preferences,
        favorite_songs: [log.song_title, ...preferences.favorite_songs].slice(
          0,
          12
        ),
      };
      await handleUpdatePreferences(nextPrefs);
    }
    await reloadAllData();
  };

  const handleSavePostWorkout = async (
    log: WorkoutLog,
    extraJoints: JointFeedback[],
    newFavoriteSong?: string,
    updatedNickname?: string
  ) => {
    await storage.saveWorkoutLog(log);
    for (const jf of extraJoints) {
      await storage.saveJointFeedback(jf);
    }
    if (newFavoriteSong || updatedNickname !== undefined) {
      await handleUpdatePreferences({
        ...preferences,
        ...(newFavoriteSong
          ? {
              favorite_songs: [
                newFavoriteSong,
                ...preferences.favorite_songs,
              ].slice(0, 12),
            }
          : {}),
        ...(updatedNickname !== undefined
          ? { user_nickname: updatedNickname }
          : {}),
      });
    }
    await reloadAllData();
  };

  const handleDeleteLog = async (id: string) => {
    await storage.deleteWorkoutLog(id);
    await reloadAllData();
  };

  const handlePickLinkedTrack = async () => {
    const picked = await musicPlayer.pickLocalTrack();
    if (!picked) return;
    const nextTracks = [
      picked,
      ...preferences.linked_tracks.filter((t) => t.id !== picked.id),
    ];
    const nextFavs = preferences.favorite_songs.includes(picked.title)
      ? preferences.favorite_songs
      : [picked.title, ...preferences.favorite_songs].slice(0, 12);
    await handleUpdatePreferences({
      ...preferences,
      linked_tracks: nextTracks,
      active_music_id: picked.id,
      favorite_songs: nextFavs,
    });
    await musicPlayer.playTrack(picked);
  };

  const handleRemoveLinkedTrack = async (track: LinkedMusicTrack) => {
    if (musicPlayer.getState().currentTrack?.id === track.id) {
      musicPlayer.stop();
    }
    if (track.source_type === "web_blob") {
      await storage.deleteMusicBlob(track.uri_or_key);
    }
    const nextTracks = preferences.linked_tracks.filter(
      (t) => t.id !== track.id
    );
    const nextActive =
      preferences.active_music_id === track.id
        ? nextTracks[0]?.id ?? null
        : preferences.active_music_id;
    await handleUpdatePreferences({
      ...preferences,
      linked_tracks: nextTracks,
      active_music_id: nextActive,
    });
  };

  const todayIso = formatLocalDateIso();
  const todayCompletedLog = useMemo(
    () => logs.find((l) => l.date_iso === todayIso),
    [logs, todayIso]
  );

  if (initError) {
    return (
      <div className="mx-auto max-w-md p-6 text-center space-y-3">
        <h1 className="text-xl font-bold text-[#B85A3A]">
          {translateUi(lang, "init_error_title")}
        </h1>
        <p className="text-sm text-[#555E58]">{initError}</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0]">
        <div className="text-center space-y-2">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-[#E3EEE8] border-t-[#3D6B59]" />
          <p className="font-bold text-base text-[#3D6B59]">
            {translateUi(lang, "loading_text")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <I18nProvider lang={lang}>
      <div className="min-h-screen bg-[#FAF7F0] overflow-x-clip">
        <div className="mx-auto max-w-md px-3.5 pt-3.5 min-w-0">
          {activeTab === "today" && (
            <TodayView
              preferences={preferences}
              selectedDay={selectedDay}
              onSelectDay={handleSelectDay}
              quickMode={quickMode}
              onToggleQuickMode={() => setQuickMode((q) => !q)}
              onChangeTier={handleChangeTier}
              onChangeLanguage={(nextLang) => void handleChangeLanguage(nextLang)}
              selectedFavoriteSong={selectedFavoriteSong}
              onSelectFavoriteSong={setSelectedFavoriteSong}
              onSelectLinkedTrack={(id) => void handleSelectLinkedTrack(id)}
              dayPlan={dayPlan}
              allExercises={allExercises}
              exerciseOverrides={exerciseOverrides}
              onOverrideExercise={handleOverrideExercise}
              onApplyAllJointProtections={handleApplyAllJointProtections}
              onStartWorkout={handleStartWorkout}
              onSaveSimpleLog={handleSaveSimpleLog}
              onPickLinkedTrack={handlePickLinkedTrack}
              todayCompletedLog={todayCompletedLog}
            />
          )}

          {activeTab === "history" && (
            <HistoryView
              logs={logs}
              stats={stats}
              preferences={preferences}
              onSwitchToAdvanced={async () => {
                await handleChangeTier("advanced");
                setActiveTab("today");
              }}
              onDeleteLog={handleDeleteLog}
            />
          )}

          {activeTab === "library" && (
            <LibraryView exercises={allExercises} preferences={preferences} />
          )}

          {activeTab === "settings" && (
            <SettingsView
              preferences={preferences}
              isPersisted={isPersisted}
              onUpdatePreferences={handleUpdatePreferences}
              onAfterRestore={reloadAllData}
              onPickLinkedTrack={handlePickLinkedTrack}
              onRemoveLinkedTrack={handleRemoveLinkedTrack}
            />
          )}
        </div>

        {/* 底部 4 大主導覽列 */}
        <nav
          aria-label="Main Navigation"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E2DAC8] bg-white/95 backdrop-blur pb-[max(0.45rem,env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5">
            {[
              { id: "today" as TabId, label: translateUi(lang, "nav_today"), icon: Dumbbell },
              { id: "history" as TabId, label: translateUi(lang, "nav_history"), icon: CalendarDays },
              { id: "library" as TabId, label: translateUi(lang, "nav_library"), icon: BookOpen },
              { id: "settings" as TabId, label: translateUi(lang, "nav_settings"), icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const activeColor =
                preferences.tier === "expert"
                  ? "text-[#5A5475]"
                  : preferences.tier === "advanced"
                  ? "text-[#B85A3A]"
                  : "text-[#3D6B59]";
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-w-0 flex-col items-center justify-center rounded-2xl py-2 px-1 whitespace-nowrap transition ${
                    active ? `${activeColor} font-extrabold` : "text-[#6D7670] font-medium"
                  }`}
                >
                  <Icon className="w-6 h-6 shrink-0" />
                  <span className="mt-0.5 text-xs truncate max-w-full">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* 全螢幕互動跟練播放器 */}
        {playerSteps && dayPlan && (
          <WorkoutPlayer
            dayPlan={dayPlan}
            initialSteps={playerSteps}
            allExercises={allExercises}
            preferences={preferences}
            selectedFavoriteSong={selectedFavoriteSong}
            initialStepIndex={playerResumeState?.stepIndex}
            initialStartedAt={playerResumeState?.startedAt}
            initialStepResults={playerResumeState?.stepResults}
            initialDowngradedIds={playerResumeState?.downgradedIds}
            initialReportedJoints={playerResumeState?.reportedJoints}
            onRecordJointDiscomfort={handleRecordJointDiscomfort}
            onFinishWorkout={(res) => {
              setPlayerSteps(null);
              setPlayerResumeState(null);
              setPostModalData(res);
            }}
            onExit={() => {
              setPlayerSteps(null);
              setPlayerResumeState(null);
            }}
          />
        )}

        {/* 課後快速打卡與分享圖卡彈窗 */}
        {postModalData && dayPlan && (
          <PostWorkoutModal
            dayPlan={dayPlan}
            durationSec={postModalData.durationSec}
            completedExercises={postModalData.completedExercises}
            downgradedIds={postModalData.downgradedIds}
            reportedJoints={postModalData.reportedJoints}
            activeSongTitle={postModalData.playedSongTitle || selectedFavoriteSong}
            preferences={preferences}
            totalCompletedCount={logs.length}
            onSaveComplete={handleSavePostWorkout}
            onReturnToLastStep={() => {
              const snap = postModalData;
              const restoredResults = { ...snap.stepResultsSnapshot };
              const lastIdx = Math.max(0, snap.stepsSnapshot.length - 1);
              const lastStepId = snap.stepsSnapshot[lastIdx]?.step_id;
              if (lastStepId) delete restoredResults[lastStepId];
              setPostModalData(null);
              setPlayerResumeState({
                stepIndex: lastIdx,
                startedAt: snap.startedAt,
                stepResults: restoredResults,
                downgradedIds: snap.downgradedIds,
                reportedJoints: snap.reportedJoints,
              });
              setPlayerSteps(snap.stepsSnapshot);
            }}
            onClose={() => {
              setPostModalData(null);
              setPlayerResumeState(null);
              setActiveTab("history");
            }}
          />
        )}
      </div>
    </I18nProvider>
  );
}

export default App;

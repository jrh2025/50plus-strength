import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Footprints,
  HeartHandshake,
  Music,
  Pause,
  Play,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  DAY_OF_WEEK_ORDER,
  formatLocalDateIso,
  type DayOfWeek,
  type DayPlan,
  type DifficultyTier,
  type Exercise,
  type UserPreferences,
  type WorkoutLog,
} from "../core/types";
import { metronomeAudio } from "../services/metronomeAudio";
import { BUILTIN_MUSIC_TRACKS } from "../core/builtinMusic";
import { musicPlayer, type MusicPlayerState } from "../services/musicPlayer";
import { AnimatedExerciseVisual } from "./AnimatedExerciseVisual";
import {
  LANGUAGE_OPTIONS,
  localizeDayPlan,
  localizeExercise,
  useI18n,
  type AppLanguage,
} from "../i18n";

interface TodayViewProps {
  preferences: UserPreferences;
  selectedDay: DayOfWeek;
  onSelectDay: (day: DayOfWeek) => void;
  quickMode: boolean;
  onToggleQuickMode: () => void;
  onChangeTier: (tier: DifficultyTier) => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  selectedFavoriteSong: string;
  onSelectFavoriteSong: (song: string) => void;
  onSelectLinkedTrack: (trackId: string) => void;
  dayPlan: DayPlan | null;
  allExercises: Exercise[];
  exerciseOverrides: Record<string, string>;
  onOverrideExercise: (origId: string, nextId: string) => void;
  onApplyAllJointProtections: () => void;
  onStartWorkout: () => void;
  onSaveSimpleLog: (log: WorkoutLog) => Promise<void>;
  onPickLinkedTrack: () => Promise<void>;
  todayCompletedLog: WorkoutLog | undefined;
}

export const TodayView: React.FC<TodayViewProps> = ({
  preferences,
  selectedDay,
  onSelectDay,
  quickMode,
  onToggleQuickMode,
  onChangeTier,
  onChangeLanguage,
  selectedFavoriteSong,
  onSelectFavoriteSong,
  onSelectLinkedTrack,
  dayPlan,
  allExercises,
  exerciseOverrides,
  onOverrideExercise,
  onApplyAllJointProtections,
  onStartWorkout,
  onSaveSimpleLog,
  onPickLinkedTrack,
  todayCompletedLog,
}) => {
  const { lang, locale, t } = useI18n();
  const localizedPlan = useMemo(
    () => (dayPlan ? localizeDayPlan(dayPlan, lang) : null),
    [dayPlan, lang]
  );
  const isAdv = preferences.tier === "advanced";
  const isExpert = preferences.tier === "expert";
  const accentBg = isExpert
    ? "bg-[#5A5475]"
    : isAdv
    ? "bg-[#B85A3A]"
    : "bg-[#3D6B59]";
  const accentText = isExpert
    ? "text-[#5A5475]"
    : isAdv
    ? "text-[#B85A3A]"
    : "text-[#3D6B59]";
  const accentSoft = isExpert
    ? "bg-[#ECEAF4]"
    : isAdv
    ? "bg-[#F7E5DE]"
    : "bg-[#E3EEE8]";
  const accentBorder = isExpert
    ? "border-[#5A5475]/30"
    : isAdv
    ? "border-[#B85A3A]/30"
    : "border-[#3D6B59]/30";

  const [musicState, setMusicState] = useState<MusicPlayerState>(() =>
    musicPlayer.getState()
  );
  useEffect(() => musicPlayer.subscribe(setMusicState), []);

  const allPlayableTracks = useMemo(
    () => [...BUILTIN_MUSIC_TRACKS, ...preferences.linked_tracks],
    [preferences.linked_tracks]
  );

  const activeLinkedTrack =
    allPlayableTracks.find((t) => t.id === preferences.active_music_id) ??
    allPlayableTracks[0] ??
    null;

  // 週三恢復日散步計時器狀態
  const [walkTargetMin, setWalkTargetMin] = useState<20 | 30>(20);
  const [walkRemainingSec, setWalkRemainingSec] = useState<number>(20 * 60);
  const [walkRunning, setWalkRunning] = useState(false);

  // 週三／週日快速打卡歌曲與休息清單
  const [quickSong, setQuickSong] = useState(
    selectedFavoriteSong || preferences.favorite_songs[0] || ""
  );
  const [restChecks, setRestChecks] = useState<string[]>([
    "water",
    "protein",
  ]);
  const [savingSimple, setSavingSimple] = useState(false);

  useEffect(() => {
    if (selectedFavoriteSong) {
      setQuickSong(selectedFavoriteSong);
    }
  }, [selectedFavoriteSong]);

  useEffect(() => {
    setWalkRemainingSec(walkTargetMin * 60);
    setWalkRunning(false);
  }, [walkTargetMin]);

  useEffect(() => {
    if (!walkRunning) return;
    const id = window.setInterval(() => {
      setWalkRemainingSec((prev) => {
        if (prev <= 1) {
          setWalkRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [walkRunning]);

  const findExerciseName = (id: string) => {
    const found = allExercises.find((e) => e.id === id);
    return found ? localizeExercise(found, lang).name_zh : id;
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const toggleRestCheck = (label: string) => {
    setRestChecks((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleSaveRecoveryOrRest = async (isRestDay: boolean) => {
    if (!localizedPlan || savingSimple) return;
    setSavingSimple(true);
    try {
      const now = new Date();
      const elapsedWalk = walkTargetMin * 60 - walkRemainingSec;
      const log: WorkoutLog = {
        id: `log_${Date.now()}`,
        date_iso: formatLocalDateIso(now),
        completed_at: now.toISOString(),
        tier: preferences.tier,
        day_of_week: localizedPlan.day,
        theme_zh: localizedPlan.theme_zh,
        quick_mode: false,
        duration_sec: isRestDay
          ? 600
          : elapsedWalk > 60
          ? elapsedWalk
          : walkTargetMin * 60,
        rpe: "easy",
        song_title: quickSong.trim(),
        notes: isRestDay ? t("rest_done_btn") : t("walk_done_btn"),
        completed_exercises: [],
        downgraded_exercise_ids: [],
        rest_checklist: isRestDay
          ? restChecks.map((k) => t(`rest_item_${k}`))
          : [`${walkTargetMin}m`],
        user_nickname: (preferences.user_nickname ?? "").trim(),
      };
      await onSaveSimpleLog(log);
    } finally {
      setSavingSimple(false);
    }
  };

  const todayDisplay = new Date().toLocaleDateString(locale, {
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  const userNickname = (preferences.user_nickname ?? "").trim();
  const greetingText = (() => {
    if (!userNickname) return "";
    const hour = new Date().getHours();
    const key =
      hour < 12
        ? "today_greet_morning"
        : hour < 18
        ? "today_greet_afternoon"
        : "today_greet_evening";
    return t(key, { name: userNickname });
  })();

  // 計算歌曲播放下拉選單目前選中值（優先對應正在播放或已選中的內建／本機音檔，否則對應自訂歌單）
  const selectValue = (() => {
    if (musicState.isPlaying && musicState.currentTrack) {
      return `track:${musicState.currentTrack.id}`;
    }
    if (
      activeLinkedTrack &&
      (!selectedFavoriteSong || selectedFavoriteSong === activeLinkedTrack.title)
    ) {
      return `track:${activeLinkedTrack.id}`;
    }
    if (
      selectedFavoriteSong &&
      preferences.favorite_songs.includes(selectedFavoriteSong)
    ) {
      return `fav:${selectedFavoriteSong}`;
    }
    if (activeLinkedTrack) {
      return `track:${activeLinkedTrack.id}`;
    }
    if (preferences.favorite_songs.length > 0) {
      return `fav:${preferences.favorite_songs[0]}`;
    }
    return "";
  })();

  const selectedTrack = selectValue.startsWith("track:")
    ? allPlayableTracks.find((tr) => tr.id === selectValue.slice(6)) ?? null
    : null;
  const selectedSongName = selectValue.startsWith("fav:")
    ? selectValue.slice(4)
    : selectedTrack?.title ?? selectedFavoriteSong;

  const handleSongSelectChange = (val: string) => {
    if (!val) return;
    if (val.startsWith("track:")) {
      const trackId = val.slice(6);
      const tr = allPlayableTracks.find((x) => x.id === trackId);
      if (tr) {
        onSelectLinkedTrack(tr.id);
        onSelectFavoriteSong(tr.title);
        setQuickSong(tr.title);
        metronomeAudio.unlock();
        void musicPlayer.playTrack(tr);
      }
    } else if (val.startsWith("fav:")) {
      const song = val.slice(4);
      if (musicState.isPlaying) {
        musicPlayer.pause();
      }
      onSelectFavoriteSong(song);
      setQuickSong(song);
    }
  };

  return (
    <div className="space-y-4 pb-28">
      {/* 頂部問候、語系快速切換與階段切換（垂直分層，手機窄螢幕絕不直排斷字） */}
      <header className="rounded-3xl bg-white p-4 shadow-sm border border-[#E2DAC8] space-y-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-[#242926] truncate">
              {t("app_title")}
            </h1>
            <select
              aria-label={t("set_lang_title")}
              value={lang}
              onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
              className="shrink-0 rounded-xl border border-[#E2DAC8] bg-[#FAF7F0] px-2.5 py-1.5 text-xs font-bold text-[#242926]"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.shortLabel}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs font-medium text-[#555E58]">{todayDisplay}</p>
          {greetingText && (
            <p className="text-sm font-bold text-[#3D6B59]">{greetingText}</p>
          )}
        </div>

        <div className="grid grid-cols-3 rounded-2xl bg-[#F3EFE4] p-1 border border-[#E2DAC8]">
          <button
            type="button"
            onClick={() => onChangeTier("basic")}
            className={`min-w-0 py-2 px-1 rounded-xl text-sm font-bold transition whitespace-nowrap truncate ${
              preferences.tier === "basic"
                ? "bg-[#3D6B59] text-white shadow-sm"
                : "text-[#555E58] hover:text-[#242926]"
            }`}
          >
            {t("tier_basic")}
          </button>
          <button
            type="button"
            onClick={() => onChangeTier("advanced")}
            className={`min-w-0 py-2 px-1 rounded-xl text-sm font-bold transition whitespace-nowrap truncate ${
              preferences.tier === "advanced"
                ? "bg-[#B85A3A] text-white shadow-sm"
                : "text-[#555E58] hover:text-[#242926]"
            }`}
          >
            {t("tier_advanced")}
          </button>
          <button
            type="button"
            onClick={() => onChangeTier("expert")}
            className={`min-w-0 py-2 px-1 rounded-xl text-sm font-bold transition whitespace-nowrap truncate ${
              preferences.tier === "expert"
                ? "bg-[#5A5475] text-white shadow-sm"
                : "text-[#555E58] hover:text-[#242926]"
            }`}
          >
            {t("tier_expert")}
          </button>
        </div>

        {/* 星期一到日快速切換列 */}
        <div className="grid grid-cols-7 gap-1">
          {DAY_OF_WEEK_ORDER.map((d) => {
            const active = selectedDay === d.value;
            return (
              <button
                key={d.value}
                type="button"
                onClick={() => onSelectDay(d.value)}
                className={`min-w-0 py-2.5 px-1 rounded-xl text-sm font-bold transition border truncate ${
                  active
                    ? `${accentBg} text-white border-transparent shadow-sm`
                    : "bg-[#FAF7F0] text-[#242926] border-[#E2DAC8] hover:bg-[#EFE9DA]"
                }`}
              >
                {t(`day_short_${d.value}`)}
              </button>
            );
          })}
        </div>
      </header>

      {/* 今日已完成提示 */}
      {todayCompletedLog && (
        <div className="flex items-center gap-3 rounded-2xl bg-[#E3EEE8] border border-[#3D6B59]/30 p-3.5 text-[#27493C]">
          <CheckCircle2 className="w-7 h-7 shrink-0 text-[#3D6B59]" />
          <div className="text-sm leading-snug">
            <p className="font-bold text-base">{t("today_done_title")}</p>
            <p>
              {t("today_done_record", {
                theme: todayCompletedLog.theme_zh,
                song: todayCompletedLog.song_title
                  ? `・♫ ${todayCompletedLog.song_title}`
                  : "",
              })}
            </p>
          </div>
        </div>
      )}

      {!localizedPlan ? (
        <div className="rounded-3xl bg-white p-8 text-center text-[#555E58] border border-[#E2DAC8]">
          {t("loading_plan")}
        </div>
      ) : (
        <>
          {/* ♫ 運動配樂與常聽歌曲播放下拉選單 */}
          <section className="rounded-2xl bg-white px-3.5 py-3 border border-[#E2DAC8] shadow-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="rounded-xl bg-[#F7E5DE] p-1.5 text-[#B85A3A] shrink-0">
                  <Music className="w-4 h-4" />
                </div>
                <span className="text-sm font-extrabold text-[#242926] truncate">
                  {t("music_label")}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onPickLinkedTrack}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#FAF7F0] border border-[#E2DAC8] px-2.5 py-1.5 text-xs font-bold text-[#27493C] whitespace-nowrap"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  {t("music_pick")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    musicPlayer.openPhoneMusicApp(selectedSongName || undefined)
                  }
                  className="rounded-xl bg-[#FAF7F0] border border-[#E2DAC8] p-1.5 text-[#555E58] shrink-0"
                  title={t("music_open_app")}
                  aria-label={t("music_open_app")}
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full">
              <select
                aria-label={t("music_label")}
                value={selectValue}
                onChange={(e) => handleSongSelectChange(e.target.value)}
                className="min-w-0 w-full flex-1 rounded-xl border border-[#E2DAC8] bg-[#FAF7F0] px-3 py-2 text-sm font-bold text-[#242926]"
              >
                <optgroup label={t("music_group_builtin")}>
                  {BUILTIN_MUSIC_TRACKS.map((tr) => (
                    <option key={tr.id} value={`track:${tr.id}`}>
                      ♫ {tr.title}
                    </option>
                  ))}
                </optgroup>
                {preferences.linked_tracks.length > 0 && (
                  <optgroup label={t("music_group_local")}>
                    {preferences.linked_tracks.map((tr) => (
                      <option key={tr.id} value={`track:${tr.id}`}>
                        ♫ {tr.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                {preferences.favorite_songs.length > 0 && (
                  <optgroup label={t("music_group_favorites")}>
                    {preferences.favorite_songs.map((song) => (
                      <option key={song} value={`fav:${song}`}>
                        ★ {song}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {selectedTrack ? (
                <button
                  type="button"
                  onClick={() => {
                    metronomeAudio.unlock();
                    void musicPlayer.toggleTrack(selectedTrack);
                  }}
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ${
                    musicState.isPlaying &&
                    musicState.currentTrack?.id === selectedTrack.id
                      ? "bg-[#B85A3A] text-white"
                      : "bg-[#E3EEE8] text-[#27493C]"
                  }`}
                >
                  {musicState.isPlaying &&
                  musicState.currentTrack?.id === selectedTrack.id ? (
                    <>
                      <Pause className="w-3.5 h-3.5" /> {t("music_pause")}
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" /> {t("music_play")}
                    </>
                  )}
                </button>
              ) : selectValue.startsWith("fav:") ? (
                <button
                  type="button"
                  onClick={() =>
                    musicPlayer.openPhoneMusicApp(selectedSongName || undefined)
                  }
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl bg-[#E3EEE8] px-3 py-2 text-xs font-bold text-[#27493C]"
                >
                  <Play className="w-3.5 h-3.5" /> {t("music_open_play")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPickLinkedTrack}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl bg-[#E3EEE8] px-3 py-2 text-xs font-bold text-[#27493C]"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  {t("music_pick")}
                </button>
              )}
            </div>
          </section>

          {/* 主題卡與快速模式 */}
          <section className={`rounded-3xl p-4 border ${accentSoft} ${accentBorder}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white whitespace-nowrap ${accentBg}`}
                >
                  {t(`day_full_${localizedPlan.day}`)}・
                  {isExpert
                    ? t("tier_expert_full")
                    : isAdv
                    ? t("tier_advanced_full")
                    : t("tier_basic_full")}
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-[#242926]">
                  {localizedPlan.theme_zh}
                </h2>
              </div>
              {localizedPlan.estimated_minutes > 0 && (
                <div className="flex items-center gap-1.5 rounded-2xl bg-white/85 px-3 py-2 text-xs font-bold text-[#242926] shrink-0 whitespace-nowrap">
                  <Clock className={`w-4 h-4 ${accentText}`} />
                  {t("minutes_approx", { n: localizedPlan.estimated_minutes })}
                </div>
              )}
            </div>

            {preferences.onboarding_two_week_mode &&
              preferences.tier === "basic" &&
              localizedPlan.items.length > 0 && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-white/80 px-3.5 py-2.5 text-sm text-[#242926]">
                  <Sparkles className="w-5 h-5 text-[#3D6B59] shrink-0" />
                  <span>{t("onboarding_banner")}</span>
                </div>
              )}

            {/* 主訓練日才顯示「10 分鐘快速版」開關 */}
            {(localizedPlan.mode === "standard_sets" ||
              localizedPlan.mode === "circuit") && (
              <div className="mt-3.5 flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 border border-[#E2DAC8]">
                <div className="flex items-center gap-2.5">
                  <Zap
                    className={`w-6 h-6 shrink-0 ${
                      quickMode ? "text-[#B85A3A]" : "text-[#555E58]"
                    }`}
                  />
                  <div>
                    <p className="font-bold text-base text-[#242926]">
                      {t("quick_mode_title")}
                    </p>
                    <p className="text-xs text-[#555E58]">
                      {t("quick_mode_desc")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={quickMode}
                  onClick={onToggleQuickMode}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
                    quickMode ? "bg-[#B85A3A]" : "bg-[#CBD5CE]"
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      quickMode ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            )}
          </section>

          {/* 關節保護主動提醒卡 */}
          {localizedPlan.joint_suggestions.length > 0 && (() => {
            const replaceableCount = localizedPlan.joint_suggestions.filter((s) => {
              if (s.suggested_exercise_id === s.original_exercise_id) return false;
              const matchedItem = localizedPlan.items.find(
                (it) => it.original_exercise_id === s.original_exercise_id
              );
              return !matchedItem || matchedItem.exercise.id !== s.suggested_exercise_id;
            }).length;
            return (
              <section className="rounded-3xl bg-[#FFF6EC] border border-[#E8B888] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-7 h-7 text-[#B85A3A] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-lg text-[#7C3419]">
                      {t("joint_alert_title")}
                    </h3>
                    <p className="text-sm text-[#6B4226] mt-0.5">
                      {replaceableCount > 0
                        ? t("joint_alert_desc", { n: replaceableCount })
                        : t("joint_alert_basic_desc")}
                    </p>
                  </div>
                </div>
                <ul className="space-y-1.5 text-sm text-[#242926] bg-white/80 rounded-2xl p-3">
                  {localizedPlan.joint_suggestions.map((s) => (
                    <li
                      key={s.original_exercise_id}
                      className="flex items-center justify-between"
                    >
                      <span>
                        {t("joint_alert_item", {
                          area: s.area_label_zh,
                          orig: s.original_name_zh,
                          sug: s.suggested_name_zh,
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
                {replaceableCount > 0 && (
                  <button
                    type="button"
                    onClick={onApplyAllJointProtections}
                    className="btn-senior w-full rounded-2xl bg-[#B85A3A] text-white font-bold text-base py-3 shadow-sm hover:opacity-95"
                  >
                    {t("joint_alert_apply")}
                  </button>
                )}
              </section>
            );
          })()}

          {/* 週三恢復日專屬介面 */}
          {localizedPlan.mode === "active_recovery" && (
            <section className="rounded-3xl bg-white p-5 border border-[#E2DAC8] space-y-4 shadow-sm">
              <div className="flex items-start gap-3">
                <Footprints className="w-7 h-7 text-[#3D6B59] shrink-0" />
                <p className="text-base leading-relaxed text-[#242926]">
                  {localizedPlan.recovery_guide_zh}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FAF7F0] p-4 border border-[#E2DAC8] text-center space-y-3">
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWalkTargetMin(20)}
                    className={`px-4 py-2 rounded-xl font-bold text-sm border ${
                      walkTargetMin === 20
                        ? "bg-[#3D6B59] text-white border-transparent"
                        : "bg-white text-[#242926] border-[#E2DAC8]"
                    }`}
                  >
                    {t("walk_20")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalkTargetMin(30)}
                    className={`px-4 py-2 rounded-xl font-bold text-sm border ${
                      walkTargetMin === 30
                        ? "bg-[#3D6B59] text-white border-transparent"
                        : "bg-white text-[#242926] border-[#E2DAC8]"
                    }`}
                  >
                    {t("walk_30")}
                  </button>
                </div>
                <p className="text-4xl font-extrabold tracking-wider text-[#3D6B59]">
                  {formatTimer(walkRemainingSec)}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWalkRunning((r) => !r)}
                    className="btn-senior rounded-2xl bg-[#3D6B59] text-white font-bold text-sm px-2.5 py-2 leading-snug text-center"
                  >
                    {walkRunning ? t("walk_pause") : t("walk_start")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveRecoveryOrRest(false)}
                    disabled={savingSimple}
                    className="btn-senior rounded-2xl bg-[#E3EEE8] text-[#27493C] font-bold text-sm px-2.5 py-2 leading-snug text-center border border-[#3D6B59]/30"
                  >
                    {t("walk_done_btn")}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-bold text-[#242926]">
                  <Music className="w-4 h-4 text-[#3D6B59] shrink-0" />
                  {t("walk_song_label")}
                </label>
                <input
                  type="text"
                  value={quickSong}
                  onChange={(e) => setQuickSong(e.target.value)}
                  placeholder={t("walk_song_ph")}
                  className="min-w-0 w-full rounded-2xl border border-[#E2DAC8] bg-[#FAF7F0] px-4 py-3 text-base"
                />
              </div>

              <button
                type="button"
                onClick={onStartWorkout}
                className="btn-senior w-full rounded-2xl bg-[#242926] text-white font-bold text-base flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" />
                {t("walk_warmup_btn")}
              </button>
            </section>
          )}

          {/* 週日完全休息日專屬介面 */}
          {localizedPlan.mode === "full_rest" && (
            <section className="rounded-3xl bg-white p-5 border border-[#E2DAC8] space-y-4 shadow-sm">
              <div className="flex items-start gap-3">
                <HeartHandshake className="w-7 h-7 text-[#3D6B59] shrink-0" />
                <p className="text-base leading-relaxed text-[#242926]">
                  {localizedPlan.recovery_guide_zh}
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="font-bold text-base text-[#242926]">
                  {t("rest_checklist_title")}
                </p>
                {[
                  { key: "water", label: t("rest_item_water") },
                  { key: "protein", label: t("rest_item_protein") },
                  { key: "sleep", label: t("rest_item_sleep") },
                ].map((item) => {
                  const checked = restChecks.includes(item.key);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleRestCheck(item.key)}
                      className={`w-full flex items-center gap-3 rounded-2xl p-3.5 border text-left font-bold text-base transition ${
                        checked
                          ? "bg-[#E3EEE8] border-[#3D6B59] text-[#27493C]"
                          : "bg-[#FAF7F0] border-[#E2DAC8] text-[#242926]"
                      }`}
                    >
                      <CheckCircle2
                        className={`w-6 h-6 shrink-0 ${
                          checked ? "text-[#3D6B59]" : "text-[#B5BEB8]"
                        }`}
                      />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-bold text-[#242926]">
                  <Music className="w-4 h-4 text-[#3D6B59]" />
                  {t("rest_song_label")}
                </label>
                <input
                  type="text"
                  value={quickSong}
                  onChange={(e) => setQuickSong(e.target.value)}
                  placeholder={t("rest_song_ph")}
                  className="min-w-0 w-full rounded-2xl border border-[#E2DAC8] bg-[#FAF7F0] px-4 py-3 text-base"
                />
              </div>

              <button
                type="button"
                onClick={() => handleSaveRecoveryOrRest(true)}
                disabled={savingSimple}
                className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-bold text-lg shadow-sm"
              >
                {t("rest_done_btn")}
              </button>
            </section>
          )}

          {/* 主訓練動作清單與準備道具 */}
          {localizedPlan.items.length > 0 && (
            <>
              <section className="rounded-2xl bg-white p-4 border border-[#E2DAC8]">
                <p className="text-sm font-bold text-[#555E58]">
                  {t("equipment_title")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {localizedPlan.required_equipment.map((eq) => (
                    <span
                      key={eq}
                      className="inline-flex items-center rounded-xl bg-[#FAF7F0] border border-[#E2DAC8] px-3 py-1.5 text-sm font-bold text-[#242926]"
                    >
                      • {eq}
                    </span>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between px-1 gap-2">
                  <h3 className="text-lg font-bold text-[#242926] min-w-0">
                    {t("today_exercises_title", {
                      n: localizedPlan.items.length,
                    })}
                  </h3>
                  <span className="text-sm font-medium text-[#555E58] shrink-0 whitespace-nowrap">
                    {localizedPlan.mode === "circuit"
                      ? t("mode_circuit", { n: localizedPlan.circuit_rounds })
                      : t("mode_sets")}
                  </span>
                </div>

                {localizedPlan.items.map((item, idx) => {
                  const ex = item.exercise;
                  const overridden = Boolean(
                    exerciseOverrides[item.original_exercise_id]
                  );
                  return (
                    <article
                      key={`${item.original_exercise_id}_${idx}`}
                      className="rounded-3xl bg-white p-3.5 border border-[#E2DAC8] shadow-sm space-y-3 overflow-hidden"
                    >
                      <div className="flex items-center gap-3.5">
                        {ex.image_path ? (
                          <img
                            src={ex.image_path}
                            alt={ex.name_zh}
                            className="w-24 h-16 object-contain rounded-2xl bg-[#FAF7F0] border border-[#EFE9DA] shrink-0"
                          />
                        ) : (
                          <AnimatedExerciseVisual
                            exerciseId={ex.id}
                            tier={ex.tier}
                            compact
                            paused
                            className="w-24 h-16 shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded-lg ${
                                ex.tier === "expert"
                                  ? "bg-[#ECEAF4] text-[#5A5475]"
                                  : ex.tier === "advanced"
                                  ? "bg-[#F7E5DE] text-[#B85A3A]"
                                  : "bg-[#E3EEE8] text-[#3D6B59]"
                              }`}
                            >
                              {t(`tier_${ex.tier}_short`)}
                            </span>
                            {overridden && (
                              <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-[#FFF3CD] text-[#7A5A00]">
                                {t("custom_adjusted")}
                              </span>
                            )}
                          </div>
                          <h4 className="text-lg font-bold text-[#242926] mt-0.5 truncate">
                            {idx + 1}. {ex.name_zh}
                          </h4>
                          <p className="text-sm font-medium text-[#555E58]">
                            {localizedPlan.mode === "circuit"
                              ? item.target_seconds
                                ? t("round_secs", { sec: item.target_seconds })
                                : t("round_reps", {
                                    reps: item.target_reps ?? 10,
                                  })
                              : item.target_seconds
                              ? t("sets_x_secs", {
                                  sets: item.sets,
                                  sec: item.target_seconds,
                                })
                              : t("sets_x_reps", {
                                  sets: item.sets,
                                  reps: item.target_reps ?? 10,
                                })}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#F3EFE4] space-y-2">
                        <p className="text-xs text-[#555E58] leading-relaxed">
                          {t("breathing_prefix")}
                          {ex.breathing_cue_zh}
                        </p>
                        {(ex.downgrade_to_id || ex.upgrade_to_id) && (
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {ex.downgrade_to_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOverrideExercise(
                                    item.original_exercise_id,
                                    ex.downgrade_to_id!
                                  )
                                }
                                className="inline-flex max-w-full items-center gap-1 rounded-xl bg-[#E3EEE8] px-3 py-1.5 text-xs font-bold text-[#27493C]"
                              >
                                <ArrowDownCircle className="w-4 h-4 shrink-0" />
                                <span className="truncate">
                                  {t("btn_downgrade_to", {
                                    name: findExerciseName(ex.downgrade_to_id),
                                  })}
                                </span>
                              </button>
                            )}
                            {ex.upgrade_to_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOverrideExercise(
                                    item.original_exercise_id,
                                    ex.upgrade_to_id!
                                  )
                                }
                                className="inline-flex max-w-full items-center gap-1 rounded-xl bg-[#F7E5DE] px-3 py-1.5 text-xs font-bold text-[#943E22]"
                              >
                                <ArrowUpCircle className="w-4 h-4 shrink-0" />
                                <span className="truncate">
                                  {t("btn_upgrade_to", {
                                    name: findExerciseName(ex.upgrade_to_id),
                                  })}
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>

              {/* 開始今日完整訓練大按鈕 */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    metronomeAudio.unlock();
                    onStartWorkout();
                  }}
                  className={`btn-senior w-full rounded-3xl ${accentBg} text-white font-extrabold text-xl py-4 shadow-md flex items-center justify-center gap-2.5 active:scale-[0.99] transition`}
                >
                  <Play className="w-6 h-6 fill-current" />
                  {t("btn_start_workout")}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

import React, { useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Music,
  Share2,
  Sparkles,
} from "lucide-react";
import {
  formatLocalDateIso,
  JOINT_AREA_OPTIONS,
  type CompletedExerciseLog,
  type DayPlan,
  type JointArea,
  type JointFeedback,
  type RpeFeeling,
  type UserPreferences,
  type WorkoutLog,
} from "../core/types";
import { shareOrDownloadCard } from "../services/shareCard";
import { BUILTIN_MUSIC_TRACKS } from "../core/builtinMusic";
import { localizeDayPlan, useI18n } from "../i18n";

interface PostWorkoutModalProps {
  dayPlan: DayPlan;
  durationSec: number;
  completedExercises: CompletedExerciseLog[];
  downgradedIds: string[];
  reportedJoints: JointArea[];
  activeSongTitle?: string;
  preferences: UserPreferences;
  totalCompletedCount: number;
  onSaveComplete: (
    log: WorkoutLog,
    extraJointFeedback: JointFeedback[],
    newFavoriteSong?: string,
    updatedNickname?: string
  ) => Promise<void>;
  onReturnToLastStep?: () => void;
  onClose: () => void;
}

export const PostWorkoutModal: React.FC<PostWorkoutModalProps> = ({
  dayPlan,
  durationSec,
  completedExercises,
  downgradedIds,
  reportedJoints,
  activeSongTitle,
  preferences,
  totalCompletedCount,
  onSaveComplete,
  onReturnToLastStep,
  onClose,
}) => {
  const { lang, t } = useI18n();
  const localizedPlan = React.useMemo(
    () => localizeDayPlan(dayPlan, lang),
    [dayPlan, lang]
  );
  const [rpe, setRpe] = useState<RpeFeeling>("just_right");
  const [songTitle, setSongTitle] = useState<string>(
    activeSongTitle ||
      preferences.favorite_songs[0] ||
      BUILTIN_MUSIC_TRACKS[0]?.title ||
      ""
  );
  const quickPickSongs = React.useMemo(() => {
    const merged = [
      ...BUILTIN_MUSIC_TRACKS.map((tr) => tr.title),
      ...preferences.favorite_songs,
    ];
    return Array.from(new Set(merged));
  }, [preferences.favorite_songs]);
  const [notes, setNotes] = useState("");
  const [nickname, setNickname] = useState<string>(
    (preferences.user_nickname ?? "").trim()
  );
  const [selectedJoints, setSelectedJoints] =
    useState<JointArea[]>(reportedJoints);
  const [savedLog, setSavedLog] = useState<WorkoutLog | null>(null);
  const [savedSessionNumber, setSavedSessionNumber] = useState<number | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>("");
  const [shareStatus, setShareStatus] = useState<string>("");
  const pendingLogIdRef = React.useRef<string>(`log_${Date.now()}`);

  const toggleJoint = (area: JointArea) => {
    setSelectedJoints((prev) =>
      prev.includes(area) ? prev.filter((x) => x !== area) : [...prev, area]
    );
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    // 在儲存前先鎖定本次累計序號，避免 reloadAllData 更新 logs.length 後又重複 +1
    const lockedSessionNumber = totalCompletedCount + 1;
    try {
      const now = new Date();
      const dateIso = formatLocalDateIso(now);
      const trimmedNick = nickname.trim();
      const logId = pendingLogIdRef.current;
      const log: WorkoutLog = {
        id: logId,
        date_iso: dateIso,
        completed_at: now.toISOString(),
        tier: dayPlan.tier,
        day_of_week: localizedPlan.day,
        theme_zh: localizedPlan.theme_zh,
        quick_mode: localizedPlan.quick_mode,
        duration_sec: Math.max(60, durationSec),
        rpe,
        song_title: songTitle.trim(),
        notes: notes.trim(),
        completed_exercises: completedExercises,
        downgraded_exercise_ids: downgradedIds,
        rest_checklist: [],
        user_nickname: trimmedNick,
      };

      const newlyChecked = selectedJoints.filter(
        (a) => !reportedJoints.includes(a)
      );
      const extraFeedback: JointFeedback[] = newlyChecked.map((area, i) => ({
        id: `jf_${logId}_${i}`,
        date_iso: dateIso,
        area,
        severity: 1,
        exercise_id: null,
        note: "課後檢核回報輕微痠緊",
      }));

      const trimmedSong = songTitle.trim();
      const shouldAddSong =
        trimmedSong.length > 0 &&
        !preferences.favorite_songs.includes(trimmedSong)
          ? trimmedSong
          : undefined;

      const prevNick = (preferences.user_nickname ?? "").trim();
      const updatedNick = trimmedNick !== prevNick ? trimmedNick : undefined;

      await onSaveComplete(log, extraFeedback, shouldAddSong, updatedNick);
      setSavedSessionNumber(lockedSessionNumber);
      setSavedLog(log);
    } catch (err) {
      setSaveError(t("post_save_err", { err: String(err) }));
    } finally {
      setSaving(false);
    }
  };

  const handleShareCard = async () => {
    if (!savedLog) return;
    setShareStatus(t("share_generating"));
    try {
      const res = await shareOrDownloadCard(savedLog, lang, {
        nickname: savedLog.user_nickname,
        totalSessions: savedSessionNumber ?? totalCompletedCount,
      });
      setShareStatus(
        res === "shared" ? t("share_ok_native") : t("share_ok_download")
      );
    } catch {
      setShareStatus(t("share_failed"));
    }
  };

  const mins = Math.max(1, Math.round(durationSec / 60));

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-[#FAF7F0] p-5 shadow-2xl border border-[#E2DAC8] max-h-[92vh] overflow-y-auto space-y-4">
        {!savedLog ? (
          <>
            <div className="text-center space-y-1.5">
              <div className="mx-auto w-14 h-14 rounded-full bg-[#E3EEE8] flex items-center justify-center text-[#3D6B59]">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-extrabold text-[#242926]">
                {t("post_title")}
              </h2>
              <p className="text-base text-[#555E58]">
                {t("post_subtitle", { theme: localizedPlan.theme_zh, min: mins })}
              </p>
            </div>

            {/* 體感強度三選一 */}
            <div className="space-y-2">
              <p className="font-bold text-base text-[#242926]">
                {t("post_rpe_q")}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    value: "easy" as RpeFeeling,
                    label: t("post_rpe_easy"),
                    emoji: "😊",
                  },
                  {
                    value: "just_right" as RpeFeeling,
                    label: t("post_rpe_just_right"),
                    emoji: "💪",
                  },
                  {
                    value: "hard" as RpeFeeling,
                    label: t("post_rpe_hard"),
                    emoji: "😅",
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRpe(opt.value)}
                    className={`min-w-0 rounded-2xl px-1.5 py-3 border text-center font-bold leading-snug transition ${
                      rpe === opt.value
                        ? "bg-[#3D6B59] text-white border-transparent shadow-sm"
                        : "bg-white text-[#242926] border-[#E2DAC8]"
                    }`}
                  >
                    <div className="text-2xl">{opt.emoji}</div>
                    <div className="text-sm mt-1">{opt.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 關節安心檢核 */}
            <div className="space-y-2">
              <p className="font-bold text-base text-[#242926]">
                {t("post_joint_q")}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedJoints([])}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold border ${
                    selectedJoints.length === 0
                      ? "bg-[#E3EEE8] text-[#27493C] border-[#3D6B59]"
                      : "bg-white text-[#555E58] border-[#E2DAC8]"
                  }`}
                >
                  {t("post_joint_ok")}
                </button>
                {JOINT_AREA_OPTIONS.map((opt) => {
                  const active = selectedJoints.includes(opt.value);
                  const areaLabel = t(`joint_${opt.value}`);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleJoint(opt.value)}
                      className={`px-3.5 py-2 rounded-xl text-sm font-bold border ${
                        active
                          ? "bg-[#F7E5DE] text-[#943E22] border-[#B85A3A]"
                          : "bg-white text-[#242926] border-[#E2DAC8]"
                      }`}
                    >
                      {t("post_joint_sore", { area: areaLabel })}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ♫ 今日搭配歌曲 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 font-bold text-base text-[#242926]">
                  <Music className="w-5 h-5 text-[#B85A3A] shrink-0" />
                  {t("post_song_q")}
                </label>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                    songTitle || "workout music"
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3D6B59] underline shrink-0"
                >
                  {t("post_yt_search")}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <input
                type="text"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder={t("post_song_ph")}
                className="min-w-0 w-full rounded-2xl border border-[#E2DAC8] bg-white px-4 py-3 text-base"
              />
              {quickPickSongs.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {quickPickSongs.map((song) => (
                    <button
                      key={song}
                      type="button"
                      onClick={() => setSongTitle(song)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        songTitle === song
                          ? "bg-[#3D6B59] text-white border-transparent"
                          : "bg-white text-[#555E58] border-[#E2DAC8]"
                      }`}
                    >
                      ♫ {song}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 完成證明暱稱（選填，同步存回設定） */}
            <div className="space-y-1.5">
              <label className="font-bold text-sm text-[#555E58]">
                {t("post_nickname_label")}
              </label>
              <input
                type="text"
                maxLength={20}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t("post_nickname_ph")}
                className="min-w-0 w-full rounded-2xl border border-[#E2DAC8] bg-white px-4 py-2.5 text-base font-bold text-[#242926]"
              />
            </div>

            {/* 心情小記 */}
            <div className="space-y-1.5">
              <label className="font-bold text-sm text-[#555E58]">
                {t("post_notes_label")}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("post_notes_ph")}
                className="min-w-0 w-full rounded-2xl border border-[#E2DAC8] bg-white px-4 py-2.5 text-base"
              />
            </div>

            {saveError && (
              <p className="rounded-2xl bg-[#F7E5DE] px-4 py-2.5 text-sm font-bold text-[#943E22]">
                {saveError}
              </p>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-extrabold text-lg shadow-md"
            >
              {saving ? t("post_saving") : t("post_save_btn")}
            </button>

            {onReturnToLastStep && (
              <button
                type="button"
                onClick={onReturnToLastStep}
                className="w-full rounded-2xl bg-white border border-[#E2DAC8] py-2.5 text-sm font-bold text-[#555E58]"
              >
                {t("post_return_last_step")}
              </button>
            )}
          </>
        ) : (
          /* 儲存完成後的 LINE 打卡圖卡分享畫面 */
          <div className="text-center space-y-4 py-2">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#E3EEE8] flex items-center justify-center text-[#3D6B59]">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#242926]">
              {t("post_saved_title")}
            </h2>
            <p className="text-base text-[#555E58]">
              {t("post_saved_desc")}
            </p>

            {shareStatus && (
              <p className="rounded-2xl bg-[#E3EEE8] px-4 py-2.5 text-sm font-bold text-[#27493C]">
                {shareStatus}
              </p>
            )}

            <button
              type="button"
              onClick={handleShareCard}
              className="btn-senior w-full rounded-2xl bg-[#B85A3A] text-white font-extrabold text-lg px-3 py-2.5 leading-snug text-center flex items-center justify-center gap-2 shadow-md"
            >
              <Share2 className="w-5 h-5 shrink-0" />
              <Download className="w-5 h-5 shrink-0" />
              <span>{t("post_share_btn")}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="btn-senior w-full rounded-2xl bg-white text-[#242926] font-bold text-base border border-[#E2DAC8]"
            >
              {t("post_back_home")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

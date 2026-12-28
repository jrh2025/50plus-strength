import React, { useMemo, useState } from "react";
import {
  Award,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Music,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  formatLocalDateIso,
  type ProgressStats,
  type UserPreferences,
  type WorkoutLog,
} from "../core/types";
import { shareOrDownloadCard } from "../services/shareCard";
import { useI18n } from "../i18n";

interface HistoryViewProps {
  logs: WorkoutLog[];
  stats: ProgressStats | null;
  preferences: UserPreferences;
  onSwitchToAdvanced: () => void;
  onDeleteLog: (id: string) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  logs,
  stats,
  preferences,
  onSwitchToAdvanced,
  onDeleteLog,
}) => {
  const { lang, t } = useI18n();
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDateIso, setSelectedDateIso] = useState(() =>
    formatLocalDateIso(new Date())
  );
  const [shareMsg, setShareMsg] = useState("");
  const [pendingDeleteLog, setPendingDeleteLog] = useState<WorkoutLog | null>(
    null
  );

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth(); // 0-11

  const logsByDate = useMemo(() => {
    const map: Record<string, WorkoutLog[]> = {};
    for (const log of logs) {
      if (!map[log.date_iso]) map[log.date_iso] = [];
      map[log.date_iso].push(log);
    }
    return map;
  }, [logs]);

  // 計算當月月曆格（以週一起始）
  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // JS getDay: 0(日)..6(六) → 轉換成 0(一)..6(日)
    const leadingBlanks = (firstDay.getDay() + 6) % 7;
    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        d
      ).padStart(2, "0")}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [year, month]);

  const selectedLogs = logsByDate[selectedDateIso] ?? [];

  const sessionNumberById = useMemo(() => {
    const map: Record<string, number> = {};
    const sortedAsc = [...logs].sort((a, b) =>
      a.completed_at.localeCompare(b.completed_at)
    );
    sortedAsc.forEach((entry, idx) => {
      map[entry.id] = idx + 1;
    });
    return map;
  }, [logs]);

  const handleShare = async (log: WorkoutLog) => {
    setShareMsg(t("share_generating"));
    try {
      const nick = (log.user_nickname || preferences.user_nickname || "").trim();
      const res = await shareOrDownloadCard(log, lang, {
        nickname: nick,
        totalSessions: sessionNumberById[log.id],
      });
      setShareMsg(
        res === "shared" ? t("share_ok_native") : t("share_ok_download")
      );
      setTimeout(() => setShareMsg(""), 3500);
    } catch {
      setShareMsg(t("share_failed"));
    }
  };

  return (
    <div className="space-y-4 pb-28">
      <header className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm">
        <h1 className="text-2xl font-extrabold text-[#242926]">
          {t("hist_title")}
        </h1>
        <p className="text-sm text-[#555E58] mt-0.5">
          {t("hist_subtitle")}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="min-w-0 rounded-2xl bg-[#E3EEE8] px-1.5 py-3">
            <p className="text-xs font-bold text-[#27493C] truncate">{t("hist_this_week")}</p>
            <p className="text-2xl font-black text-[#3D6B59] mt-0.5 tabular-nums">
              {stats?.this_week_sessions ?? 0}
              {t("hist_unit_times") && (
                <span className="text-xs font-bold ml-0.5">{t("hist_unit_times")}</span>
              )}
            </p>
          </div>
          <div className="min-w-0 rounded-2xl bg-[#F7E5DE] px-1.5 py-3">
            <p className="text-xs font-bold text-[#943E22] truncate">{t("hist_streak")}</p>
            <p className="text-2xl font-black text-[#B85A3A] mt-0.5 tabular-nums">
              {stats?.consecutive_active_weeks ?? 0}
              <span className="text-xs font-bold ml-0.5">{t("hist_unit_weeks")}</span>
            </p>
          </div>
          <div className="min-w-0 rounded-2xl bg-[#FAF7F0] px-1.5 py-3 border border-[#E2DAC8]">
            <p className="text-xs font-bold text-[#555E58] truncate">{t("hist_total_min")}</p>
            <p className="text-2xl font-black text-[#242926] mt-0.5 tabular-nums">
              {stats?.total_minutes ?? 0}
              <span className="text-xs font-bold ml-0.5">{t("hist_unit_mins")}</span>
            </p>
          </div>
        </div>
      </header>

      {/* Rust 核心演算之進階挑戰推薦 */}
      {stats?.upgrade_recommendation?.should_suggest && (
        <section className="rounded-3xl bg-[#F7E5DE] border border-[#B85A3A]/35 p-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-6 h-6 text-[#B85A3A] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-extrabold text-base text-[#7C3419]">
                {stats.upgrade_recommendation.title_zh}
              </h2>
              <p className="text-sm text-[#6B4226] mt-0.5">
                {stats.upgrade_recommendation.reason_zh}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchToAdvanced}
            className="btn-senior w-full rounded-2xl bg-[#B85A3A] text-white font-bold text-base"
          >
            {t("hist_switch_adv_btn")}
          </button>
        </section>
      )}

      {/* 近期關節提醒摘要 */}
      {stats && stats.recent_joint_alerts.length > 0 && (
        <section className="rounded-2xl bg-[#FFF6EC] border border-[#E8B888] p-3.5 flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-[#B85A3A] shrink-0 mt-0.5" />
          <div className="text-sm text-[#7C3419]">
            <p className="font-bold">{t("hist_joint_recent")}</p>
            <p className="mt-0.5">
              {stats.recent_joint_alerts
                .map(
                  (a) =>
                    `${t(`joint_${a.area}`) || a.area_label_zh} (${a.count_last_14_days})`
                )
                .join(", ")}
              . {t("hist_joint_hint")}
            </p>
          </div>
        </section>
      )}

      {/* 互動月曆打卡視圖 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-lg text-[#242926]">
            <CalendarIcon className="w-5 h-5 text-[#3D6B59]" />
            {t("hist_month_label", { year, month: month + 1 })}
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setCursorDate(new Date(year, month - 1, 1))}
              className="p-2 rounded-xl bg-[#FAF7F0] border border-[#E2DAC8]"
              aria-label="Prev"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date(year, month + 1, 1))}
              className="p-2 rounded-xl bg-[#FAF7F0] border border-[#E2DAC8]"
              aria-label="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center text-xs font-bold text-[#555E58]">
          {[
            t("day_short_mon"),
            t("day_short_tue"),
            t("day_short_wed"),
            t("day_short_thu"),
            t("day_short_fri"),
            t("day_short_sat"),
            t("day_short_sun"),
          ].map((w, idx) => (
            <div key={idx} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, i) => {
            if (!cell.day || !cell.iso) {
              return <div key={`blank_${i}`} className="h-11" />;
            }
            const dayLogs = logsByDate[cell.iso] ?? [];
            const isSelected = cell.iso === selectedDateIso;
            const hasAdv = dayLogs.some((l) => l.tier === "advanced");
            const hasAny = dayLogs.length > 0;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDateIso(cell.iso!)}
                className={`h-11 rounded-xl flex flex-col items-center justify-center text-sm font-bold border transition ${
                  isSelected
                    ? "bg-[#242926] text-white border-transparent"
                    : hasAny
                    ? "bg-[#E3EEE8]/70 text-[#242926] border-[#3D6B59]/30"
                    : "bg-[#FAF7F0] text-[#242926] border-transparent"
                }`}
              >
                <span>{cell.day}</span>
                {hasAny && (
                  <span
                    className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                      hasAdv ? "bg-[#B85A3A]" : "bg-[#3D6B59]"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* 選定日期的詳細日記卡片 */}
        <div className="pt-2 border-t border-[#F3EFE4] space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="font-bold text-base text-[#242926]">
              {t("hist_day_diary", { date: selectedDateIso })}
            </p>
            {shareMsg && (
              <span className="text-xs font-bold text-[#3D6B59]">
                {shareMsg}
              </span>
            )}
          </div>

          {selectedLogs.length === 0 ? (
            <p className="rounded-2xl bg-[#FAF7F0] p-4 text-center text-sm text-[#555E58]">
              {t("hist_no_log")}
            </p>
          ) : (
            selectedLogs.map((log) => (
              <article
                key={log.id}
                className="rounded-2xl bg-[#FAF7F0] p-3.5 border border-[#E2DAC8] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold text-white ${
                        log.tier === "expert"
                          ? "bg-[#5A5475]"
                          : log.tier === "advanced"
                          ? "bg-[#B85A3A]"
                          : "bg-[#3D6B59]"
                      }`}
                    >
                      {t(`tier_${log.tier}`)}
                    </span>
                    <h3 className="text-lg font-extrabold text-[#242926] mt-1">
                      {log.theme_zh}
                    </h3>
                  </div>
                  <span className="text-sm font-bold text-[#555E58]">
                    {t("minutes_approx", {
                      n: Math.max(1, Math.round(log.duration_sec / 60)),
                    })}
                  </span>
                </div>

                {log.song_title && (
                  <p className="flex items-center gap-1.5 text-sm font-bold text-[#B85A3A]">
                    <Music className="w-4 h-4" />
                    {t("hist_song_prefix", { song: log.song_title })}
                  </p>
                )}

                {log.notes && (
                  <p className="text-sm text-[#555E58]">
                    {t("hist_notes_prefix", { notes: log.notes })}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleShare(log)}
                    className="flex-1 rounded-xl bg-white border border-[#E2DAC8] py-2 px-3 text-sm font-bold text-[#3D6B59] flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-4 h-4" />
                    {t("hist_share_btn")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteLog(log)}
                    className="rounded-xl bg-white border border-[#E2DAC8] py-2 px-3 text-sm font-bold text-[#9CA3AF] hover:text-[#B85A3A]"
                    aria-label={t("hist_delete_ok")}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* ♫ 我的運動金曲榜 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#B85A3A]" />
          <h2 className="text-lg font-extrabold text-[#242926]">
            {t("hist_top_songs")}
          </h2>
        </div>
        {!stats || stats.top_songs.length === 0 ? (
          <p className="text-sm text-[#555E58]">{t("hist_no_songs")}</p>
        ) : (
          <ul className="space-y-2">
            {stats.top_songs.map((song, idx) => (
              <li
                key={song.title}
                className="flex items-center justify-between rounded-2xl bg-[#FAF7F0] px-3.5 py-2.5 border border-[#EFE9DA]"
              >
                <span className="min-w-0 flex-1 truncate font-bold text-base text-[#242926]">
                  {idx + 1}. ♫ {song.title}
                </span>
                <span className="ml-2 shrink-0 whitespace-nowrap rounded-full bg-[#F7E5DE] px-3 py-0.5 text-xs font-bold text-[#B85A3A]">
                  {t("hist_song_count", { n: song.count })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 刪除運動紀錄確認對話框 */}
      {pendingDeleteLog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 space-y-4 shadow-2xl border border-[#E2DAC8]">
            <h3 className="text-xl font-extrabold text-[#242926]">
              {t("hist_delete_title")}
            </h3>
            <p className="text-sm text-[#555E58] leading-relaxed">
              {t("hist_delete_desc", {
                date: pendingDeleteLog.date_iso,
                theme: pendingDeleteLog.theme_zh,
              })}
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteLog(null)}
                className="btn-senior flex-1 rounded-2xl bg-[#F3EFE4] text-[#242926] font-bold text-sm"
              >
                {t("hist_delete_cancel")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetId = pendingDeleteLog.id;
                  setPendingDeleteLog(null);
                  await onDeleteLog(targetId);
                }}
                className="btn-senior flex-1 rounded-2xl bg-[#B85A3A] text-white font-bold text-sm"
              >
                {t("hist_delete_ok")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

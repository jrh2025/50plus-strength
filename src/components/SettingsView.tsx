import React, { useEffect, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  FolderOpen,
  Info,
  Music,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import {
  formatLocalDateIso,
  type BackupEnvelope,
  type FontScale,
  type LinkedMusicTrack,
  type UserPreferences,
} from "../core/types";
import { exportBackupViaAndroid } from "../services/nativeBridge";
import {
  serializeBackupWithCore,
  validateBackupWithCore,
} from "../core/wasmBridge";
import {
  coachVoice,
  getAndroidTtsStatus,
  installAndroidTtsData,
  openAndroidTtsSettings,
  type AndroidTtsStatus,
} from "../services/coachVoice";
import { BUILTIN_MUSIC_TRACKS } from "../core/builtinMusic";
import { metronomeAudio } from "../services/metronomeAudio";
import { musicPlayer, type MusicPlayerState } from "../services/musicPlayer";
import { storage } from "../storage";
import { LANGUAGE_OPTIONS, useI18n } from "../i18n";

interface SettingsViewProps {
  preferences: UserPreferences;
  isPersisted: boolean;
  onUpdatePreferences: (next: UserPreferences) => Promise<void>;
  onAfterRestore: () => Promise<void>;
  onPickLinkedTrack: () => Promise<void>;
  onRemoveLinkedTrack: (track: LinkedMusicTrack) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  isPersisted,
  onUpdatePreferences,
  onAfterRestore,
  onPickLinkedTrack,
  onRemoveLinkedTrack,
}) => {
  const { lang, t } = useI18n();
  const [newSong, setNewSong] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [musicState, setMusicState] = useState<MusicPlayerState>(() =>
    musicPlayer.getState()
  );
  const [ttsStatus, setTtsStatus] = useState<AndroidTtsStatus | null>(null);
  const [pendingImport, setPendingImport] = useState<BackupEnvelope | null>(
    null
  );

  useEffect(() => musicPlayer.subscribe(setMusicState), []);

  const refreshTtsStatus = React.useCallback(() => {
    setTtsStatus(getAndroidTtsStatus(lang));
  }, [lang]);

  useEffect(() => {
    refreshTtsStatus();
    const timer1 = window.setTimeout(refreshTtsStatus, 1200);
    const timer2 = window.setTimeout(refreshTtsStatus, 3000);
    window.addEventListener("focus", refreshTtsStatus);
    document.addEventListener("visibilitychange", refreshTtsStatus);
    return () => {
      window.clearTimeout(timer1);
      window.clearTimeout(timer2);
      window.removeEventListener("focus", refreshTtsStatus);
      document.removeEventListener("visibilitychange", refreshTtsStatus);
    };
  }, [refreshTtsStatus]);

  const updatePref = (patch: Partial<UserPreferences>) => {
    void onUpdatePreferences({ ...preferences, ...patch });
  };

  const handleAddSong = () => {
    const trimmed = newSong.trim();
    if (!trimmed) return;
    if (!preferences.favorite_songs.includes(trimmed)) {
      updatePref({
        favorite_songs: [...preferences.favorite_songs, trimmed],
      });
    }
    setNewSong("");
  };

  const handleRemoveSong = (song: string) => {
    updatePref({
      favorite_songs: preferences.favorite_songs.filter((s) => s !== song),
    });
  };

  const handleExportBackup = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const snapshot = await storage.exportSnapshot();
      const prettyJson = await serializeBackupWithCore(snapshot);
      const filename = `50plus-backup-${formatLocalDateIso()}.json`;

      const nativeRes = await exportBackupViaAndroid(filename, prettyJson);
      if (nativeRes !== null) {
        if (nativeRes.status === "saved" || nativeRes.status === "shared") {
          setStatusMsg(
            t("set_export_ok_file", {
              filename: nativeRes.filename || filename,
            })
          );
        } else if (nativeRes.status === "cancelled") {
          setStatusMsg(t("set_export_cancelled"));
        } else {
          setStatusMsg(
            t("set_export_err", {
              err: nativeRes.message || "Unknown error",
            })
          );
        }
        return;
      }

      const blob = new Blob([prettyJson], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatusMsg(t("set_export_ok"));
    } catch (e) {
      setStatusMsg(t("set_export_err", { err: String(e) }));
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const envelope = await validateBackupWithCore(text);
      // 先跳出確認預覽對話框，避免無提示直接覆蓋本機資料
      setPendingImport(envelope);
    } catch (err) {
      setStatusMsg(t("set_import_err", { err: String(err) }));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    try {
      await storage.importSnapshot(pendingImport);
      await onAfterRestore();
      setStatusMsg(
        t("set_import_ok", { n: pendingImport.workout_logs.length })
      );
    } catch (err) {
      setStatusMsg(t("set_import_err", { err: String(err) }));
    } finally {
      setPendingImport(null);
    }
  };

  return (
    <div className="space-y-4 pb-28">
      <header className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm">
        <h1 className="text-2xl font-extrabold text-[#242926]">
          {t("set_title")}
        </h1>
        <p className="text-sm text-[#555E58] mt-0.5">{t("set_subtitle")}</p>
      </header>

      {/* 多國語言切換（繁中 / English / 日本語 / 简中） */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <h2 className="text-lg font-extrabold text-[#242926]">
          {t("set_lang_title")}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updatePref({ language: opt.value })}
              className={`btn-senior rounded-2xl font-bold text-sm border ${
                lang === opt.value
                  ? "bg-[#3D6B59] text-white border-transparent shadow-sm"
                  : "bg-[#FAF7F0] text-[#242926] border-[#E2DAC8]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* 個人暱稱（用於問候、完成證明圖卡與完工語音祝賀） */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-2.5 overflow-hidden">
        <h2 className="text-lg font-extrabold text-[#242926]">
          {t("set_nickname_title")}
        </h2>
        <div className="flex items-center gap-2 w-full">
          <input
            type="text"
            maxLength={20}
            value={preferences.user_nickname ?? ""}
            onChange={(e) => updatePref({ user_nickname: e.target.value })}
            placeholder={t("set_nickname_ph")}
            className="min-w-0 w-full flex-1 rounded-2xl border border-[#E2DAC8] bg-[#FAF7F0] px-3.5 py-2.5 text-base font-bold text-[#242926]"
          />
          {(preferences.user_nickname ?? "").trim().length > 0 && (
            <button
              type="button"
              onClick={() => updatePref({ user_nickname: "" })}
              className="rounded-2xl border border-[#E2DAC8] bg-[#FAF7F0] px-3 py-2.5 text-sm font-bold text-[#555E58] shrink-0 whitespace-nowrap"
            >
              {t("set_nickname_clear")}
            </button>
          )}
        </div>
        <p className="text-xs text-[#555E58]">{t("set_nickname_desc")}</p>
      </section>

      {/* 字體大小切換 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3 overflow-hidden">
        <h2 className="text-lg font-extrabold text-[#242926]">
          {t("set_font_title")}
        </h2>
        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2">
          {[
            { value: "normal" as FontScale, label: t("set_font_normal") },
            { value: "large" as FontScale, label: t("set_font_large") },
            { value: "xlarge" as FontScale, label: t("set_font_xlarge") },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updatePref({ font_scale: opt.value })}
              className={`min-h-[48px] rounded-2xl px-1.5 py-2 leading-tight text-center font-bold text-xs border ${
                preferences.font_scale === opt.value
                  ? "bg-[#3D6B59] text-white border-transparent"
                  : "bg-[#FAF7F0] text-[#242926] border-[#E2DAC8]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* 訓練階段與新手兩週適應期 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <h2 className="text-lg font-extrabold text-[#242926]">
          {t("set_plan_title")}
        </h2>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF7F0] p-3.5 border border-[#E2DAC8]">
          <div>
            <p className="font-bold text-base text-[#242926]">
              {t("set_onboarding_title")}
            </p>
            <p className="text-xs text-[#555E58]">
              {t("set_onboarding_desc")}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.onboarding_two_week_mode}
            onClick={() =>
              updatePref({
                onboarding_two_week_mode: !preferences.onboarding_two_week_mode,
              })
            }
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
              preferences.onboarding_two_week_mode
                ? "bg-[#3D6B59]"
                : "bg-[#CBD5CE]"
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                preferences.onboarding_two_week_mode
                  ? "translate-x-7"
                  : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </section>

      {/* 語音教練與節拍音效 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <h2 className="text-lg font-extrabold text-[#242926]">
          {t("set_audio_title")}
        </h2>

        <div className="flex items-center justify-between rounded-2xl bg-[#FAF7F0] p-3 border border-[#E2DAC8]">
          <span className="font-bold text-base">{t("set_voice_toggle")}</span>
          <button
            type="button"
            onClick={() =>
              updatePref({ voice_enabled: !preferences.voice_enabled })
            }
            className={`px-4 py-2 rounded-xl font-bold text-sm ${
              preferences.voice_enabled
                ? "bg-[#3D6B59] text-white"
                : "bg-[#E2DAC8] text-[#555E58]"
            }`}
          >
            {preferences.voice_enabled ? t("set_enabled") : t("set_disabled")}
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-bold text-[#555E58]">
            {t("set_rate_label")}
          </p>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2">
            {[
              { rate: 0.85, label: t("set_rate_slow") },
              { rate: 0.95, label: t("set_rate_std") },
              { rate: 1.15, label: t("set_rate_fast") },
            ].map((r) => (
              <button
                key={r.rate}
                type="button"
                onClick={() => updatePref({ voice_rate: r.rate })}
                className={`px-2 py-2.5 rounded-xl text-sm font-bold border leading-snug text-center ${
                  Math.abs(preferences.voice_rate - r.rate) < 0.05
                    ? "bg-[#3D6B59] text-white border-transparent"
                    : "bg-[#FAF7F0] text-[#242926] border-[#E2DAC8]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              metronomeAudio.unlock();
              coachVoice.speak(
                t("voice_demo_greeting"),
                true,
                preferences.voice_rate,
                true,
                lang
              );
              window.setTimeout(refreshTtsStatus, 600);
            }}
            className="btn-senior rounded-2xl bg-[#E3EEE8] text-[#27493C] font-bold text-sm px-2 py-2 leading-snug text-center flex items-center justify-center gap-1.5"
          >
            <Volume2 className="w-5 h-5 shrink-0" />
            <span>{t("set_test_voice")}</span>
          </button>
          <button
            type="button"
            onClick={() => metronomeAudio.playTestSequence(true)}
            className="btn-senior rounded-2xl bg-[#F7E5DE] text-[#943E22] font-bold text-sm px-2 py-2 leading-snug text-center flex items-center justify-center gap-1.5"
          >
            <Music className="w-4 h-4 shrink-0" />
            <span>{t("set_test_beat")}</span>
          </button>
        </div>

        {/* Android 缺語音包／初始化失敗提醒與一鍵下載／設定引導 */}
        {ttsStatus &&
          ((ttsStatus.ready && !ttsStatus.supported) ||
            ttsStatus.initFailed) && (
          <div className="rounded-2xl bg-[#FFF6EC] border border-[#E8B888] p-3.5 space-y-2.5">
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-[#943E22]">
                {t("set_tts_missing_title")}
              </p>
              <p className="text-xs text-[#7C3419] leading-relaxed">
                {t("set_tts_missing_desc")}
              </p>
              {ttsStatus.engineLabel && (
                <p className="text-[11px] font-bold text-[#7C3419]/80">
                  {t("set_tts_engine_label", { engine: ttsStatus.engineLabel })}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const ok = installAndroidTtsData();
                  if (!ok) {
                    setStatusMsg(t("set_tts_open_failed"));
                  }
                  window.setTimeout(refreshTtsStatus, 1500);
                }}
                className="rounded-xl bg-[#B85A3A] text-white font-bold text-xs py-2.5 px-2 leading-snug text-center"
              >
                {t("set_tts_install_btn")}
              </button>
              <button
                type="button"
                onClick={() => {
                  const ok = openAndroidTtsSettings();
                  if (!ok) {
                    setStatusMsg(t("set_tts_open_failed"));
                  }
                  window.setTimeout(refreshTtsStatus, 1500);
                }}
                className="rounded-xl bg-white border border-[#E8B888] text-[#7C3419] font-bold text-xs py-2.5 px-2 leading-snug text-center"
              >
                {t("set_tts_settings_btn")}
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between rounded-2xl bg-[#FAF7F0] p-3 border border-[#E2DAC8]">
          <span className="font-bold text-base">{t("set_beat_toggle")}</span>
          <button
            type="button"
            onClick={() =>
              updatePref({ metronome_enabled: !preferences.metronome_enabled })
            }
            className={`px-4 py-2 rounded-xl font-bold text-sm ${
              preferences.metronome_enabled
                ? "bg-[#3D6B59] text-white"
                : "bg-[#E2DAC8] text-[#555E58]"
            }`}
          >
            {preferences.metronome_enabled
              ? t("set_enabled")
              : t("set_disabled")}
          </button>
        </div>
      </section>

      {/* 連結手機音樂與我的常用運動歌單 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Music className="w-5 h-5 text-[#B85A3A]" />
          <h2 className="text-lg font-extrabold text-[#242926]">
            {t("set_music_title")}
          </h2>
        </div>
        <p className="text-xs text-[#555E58]">{t("set_music_desc")}</p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onPickLinkedTrack}
            className="btn-senior rounded-2xl bg-[#B85A3A] text-white font-bold text-xs px-2 py-2 leading-snug text-center flex items-center justify-center gap-1.5"
          >
            <FolderOpen className="w-4 h-4 shrink-0" />
            <span>{t("set_pick_music")}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              musicPlayer.openPhoneMusicApp(
                preferences.favorite_songs[0] || BUILTIN_MUSIC_TRACKS[0].title
              )
            }
            className="btn-senior rounded-2xl bg-[#FAF7F0] border border-[#E2DAC8] text-[#242926] font-bold text-xs px-2 py-2 leading-snug text-center flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>{t("set_open_music_app")}</span>
          </button>
        </div>

        {/* 內建 6 首專屬運動音樂 */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#555E58]">
            {t("set_builtin_list")}
          </p>
          {BUILTIN_MUSIC_TRACKS.map((track) => {
            const isCurrent =
              musicState.isPlaying && musicState.currentTrack?.id === track.id;
            const isActiveDefault = preferences.active_music_id === track.id;
            return (
              <div
                key={track.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF7F0] px-3 py-2.5 border border-[#E2DAC8]"
              >
                <button
                  type="button"
                  onClick={() => updatePref({ active_music_id: track.id })}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="text-sm font-extrabold text-[#242926] truncate">
                    ♫ {track.title}
                  </p>
                  <p className="text-[11px] text-[#3D6B59] font-bold">
                    {isActiveDefault
                      ? t("set_default_music")
                      : t("set_set_default")}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    metronomeAudio.unlock();
                    void musicPlayer.toggleTrack(track);
                  }}
                  className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1 ${
                    isCurrent
                      ? "bg-[#B85A3A] text-white"
                      : "bg-[#E3EEE8] text-[#27493C]"
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Pause className="w-3.5 h-3.5" /> {t("music_pause")}
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" /> {t("music_play")}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {preferences.linked_tracks.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#555E58]">
              {t("set_linked_list")}
            </p>
            {preferences.linked_tracks.map((track) => {
              const isCurrent =
                musicState.isPlaying && musicState.currentTrack?.id === track.id;
              const isActiveDefault = preferences.active_music_id === track.id;
              return (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF7F0] px-3 py-2.5 border border-[#E2DAC8]"
                >
                  <button
                    type="button"
                    onClick={() => updatePref({ active_music_id: track.id })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-sm font-extrabold text-[#242926] truncate">
                      ♫ {track.title}
                    </p>
                    <p className="text-[11px] text-[#3D6B59] font-bold">
                      {isActiveDefault
                        ? t("set_default_music")
                        : t("set_set_default")}
                    </p>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        metronomeAudio.unlock();
                        void musicPlayer.toggleTrack(track);
                      }}
                      className={`rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1 ${
                        isCurrent
                          ? "bg-[#B85A3A] text-white"
                          : "bg-[#E3EEE8] text-[#27493C]"
                      }`}
                    >
                      {isCurrent ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> {t("music_pause")}
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> {t("music_play")}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onRemoveLinkedTrack(track)}
                      className="p-2 text-[#9CA3AF] hover:text-[#B85A3A]"
                      aria-label={`Remove ${track.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1 w-full">
          <input
            type="text"
            value={newSong}
            onChange={(e) => setNewSong(e.target.value)}
            placeholder={t("set_add_song_ph")}
            className="min-w-0 w-full flex-1 rounded-2xl border border-[#E2DAC8] bg-[#FAF7F0] px-3 py-2.5 text-sm"
          />
          <button
            type="button"
            onClick={handleAddSong}
            className="shrink-0 whitespace-nowrap rounded-2xl bg-[#3D6B59] text-white px-3.5 py-2.5 text-sm font-bold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            {t("set_add_btn")}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {preferences.favorite_songs.map((song) => (
            <span
              key={song}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#FAF7F0] border border-[#E2DAC8] px-3.5 py-1.5 text-sm font-bold"
            >
              <span className="min-w-0 truncate">♫ {song}</span>
              <button
                type="button"
                onClick={() => handleRemoveSong(song)}
                className="shrink-0 text-[#9CA3AF] hover:text-[#B85A3A]"
                aria-label={`Remove ${song}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* 資料安全與換機備份 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#3D6B59]" />
          <h2 className="text-lg font-extrabold text-[#242926]">
            {t("set_backup_title")}
          </h2>
        </div>
        <p className="text-sm text-[#555E58]">
          {t("set_storage_status")}
          <strong className="text-[#3D6B59]">
            {isPersisted
              ? t("set_storage_persisted")
              : t("set_storage_normal")}
          </strong>
        </p>

        {statusMsg && (
          <p className="rounded-2xl bg-[#E3EEE8] p-3 text-sm font-bold text-[#27493C]">
            {statusMsg}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            disabled={exporting}
            className="btn-senior rounded-2xl bg-[#3D6B59] text-white font-bold text-sm px-2 py-2 leading-snug text-center flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{t("set_export_btn")}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-senior rounded-2xl bg-[#FAF7F0] border border-[#E2DAC8] text-[#242926] font-bold text-sm px-2 py-2 leading-snug text-center flex items-center justify-center gap-1.5"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{t("set_import_btn")}</span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json,text/plain,application/octet-stream"
          onChange={handleImportFile}
          className="hidden"
        />
      </section>

      {/* 運動安全免責聲明與隱私保護 */}
      <section className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-2.5">
        <div className="flex items-center gap-2">
          <Info className="w-5 h-5 text-[#3D6B59]" />
          <h2 className="text-lg font-extrabold text-[#242926]">
            {t("set_safety_title")}
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#555E58]">
          {t("set_safety_disclaimer")}
        </p>
        <p className="text-xs leading-relaxed text-[#555E58] rounded-2xl bg-[#FAF7F0] p-3 border border-[#E2DAC8]">
          {t("set_privacy_summary")}
        </p>
        <div className="flex items-center justify-between pt-1 text-xs">
          <a
            href="https://jrh2025.github.io/50plus-strength/privacy-policy.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#3D6B59] underline"
          >
            {t("set_privacy_link")}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <span className="font-bold text-[#6D7670]">
            {t("set_version_label")}
          </span>
        </div>
      </section>

      {/* 匯入備份檔前確認對話框 */}
      {pendingImport && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 space-y-4 shadow-2xl border border-[#E2DAC8]">
            <h3 className="text-xl font-extrabold text-[#242926]">
              {t("set_import_confirm_title")}
            </h3>
            <p className="text-sm text-[#555E58] leading-relaxed">
              {t("set_import_confirm_desc")}
            </p>
            <p className="rounded-2xl bg-[#FAF7F0] p-3 border border-[#E2DAC8] text-xs font-bold text-[#242926]">
              {t("set_import_confirm_meta", {
                date: pendingImport.exported_at.slice(0, 10) || "—",
                logs: pendingImport.workout_logs.length,
                joints: pendingImport.joint_feedback.length,
              })}
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="btn-senior flex-1 rounded-2xl bg-[#F3EFE4] text-[#242926] font-bold text-sm"
              >
                {t("set_import_confirm_cancel")}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmImport()}
                className="btn-senior flex-1 rounded-2xl bg-[#B85A3A] text-white font-bold text-sm"
              >
                {t("set_import_confirm_ok")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

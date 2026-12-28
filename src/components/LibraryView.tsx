import React, { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Maximize2,
  Pause,
  Play,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  BodyPart,
  DifficultyTier,
  Exercise,
  UserPreferences,
} from "../core/types";
import { coachVoice } from "../services/coachVoice";
import { metronomeAudio } from "../services/metronomeAudio";
import { AnimatedExerciseVisual } from "./AnimatedExerciseVisual";
import {
  getLocalizedRoutines,
  localizeExercise,
  useI18n,
  type LibraryRoutineItem,
} from "../i18n";

interface LibraryViewProps {
  exercises: Exercise[];
  preferences: UserPreferences;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  exercises,
  preferences,
}) => {
  const { lang, t } = useI18n();
  const [tierFilter, setTierFilter] = useState<
    "all" | DifficultyTier | "routine"
  >("all");
  const [partFilter, setPartFilter] = useState<"all" | BodyPart>("all");
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [activeRoutine, setActiveRoutine] = useState<LibraryRoutineItem | null>(
    null
  );
  const [modalVisualMode, setModalVisualMode] = useState<"animated" | "image">(
    "animated"
  );
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(1.5);
  const [zoomSlow, setZoomSlow] = useState(false);
  const [zoomPaused, setZoomPaused] = useState(false);

  const openZoomModal = () => {
    setZoomScale(1.5);
    setZoomSlow(false);
    setZoomPaused(false);
    setIsZoomOpen(true);
  };

  const localizedExercises = useMemo(
    () => exercises.map((ex) => localizeExercise(ex, lang)),
    [exercises, lang]
  );

  const localizedRoutines = useMemo(
    () => getLocalizedRoutines(lang),
    [lang]
  );

  const activeLocalized = useMemo(
    () =>
      activeExercise
        ? localizedExercises.find((e) => e.id === activeExercise.id) ??
          localizeExercise(activeExercise, lang)
        : null,
    [activeExercise, localizedExercises, lang]
  );

  const activeRoutineLocalized = useMemo(
    () =>
      activeRoutine
        ? localizedRoutines.find((r) => r.id === activeRoutine.id) ??
          activeRoutine
        : null,
    [activeRoutine, localizedRoutines]
  );

  const filtered = useMemo(() => {
    if (tierFilter === "routine") return [];
    return localizedExercises.filter((ex) => {
      if (tierFilter !== "all" && ex.tier !== tierFilter) return false;
      if (partFilter !== "all" && ex.body_part !== partFilter) return false;
      return true;
    });
  }, [localizedExercises, tierFilter, partFilter]);

  const showRoutines =
    tierFilter === "routine" || (tierFilter === "all" && partFilter === "all");

  const downgradeTarget = useMemo(() => {
    if (!activeLocalized?.downgrade_to_id) return null;
    return (
      localizedExercises.find((e) => e.id === activeLocalized.downgrade_to_id) ??
      null
    );
  }, [activeLocalized, localizedExercises]);

  const upgradeTarget = useMemo(() => {
    if (!activeLocalized?.upgrade_to_id) return null;
    return (
      localizedExercises.find((e) => e.id === activeLocalized.upgrade_to_id) ??
      null
    );
  }, [activeLocalized, localizedExercises]);

  const tierBadgeStyle = (tier: DifficultyTier) => {
    switch (tier) {
      case "expert":
        return "bg-[#ECEAF4] text-[#5A5475]";
      case "advanced":
        return "bg-[#F7E5DE] text-[#B85A3A]";
      default:
        return "bg-[#E3EEE8] text-[#3D6B59]";
    }
  };

  const tierShortLabel = (tier: DifficultyTier) => t(`tier_${tier}_short`);

  const tierFullLabel = (tier: DifficultyTier) => t(`tier_${tier}_full`);

  return (
    <div className="space-y-4 pb-28">
      <header className="rounded-3xl bg-white p-4 border border-[#E2DAC8] shadow-sm space-y-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#242926]">
            {t("lib_title")}
          </h1>
          <p className="text-sm text-[#555E58] mt-0.5">
            {t("lib_subtitle")}
          </p>
        </div>

        {/* 難度／類別篩選 */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "all" as const, label: t("lib_all"), full: true },
            { value: "basic" as const, label: t("lib_basic"), full: false },
            { value: "advanced" as const, label: t("lib_adv"), full: false },
            { value: "expert" as const, label: t("lib_expert"), full: false },
            { value: "routine" as const, label: t("lib_routine"), full: false },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setTierFilter(item.value);
                if (item.value === "routine") {
                  setPartFilter("all");
                }
              }}
              className={`${
                item.full ? "col-span-2" : ""
              } py-2.5 px-2 rounded-xl text-xs font-bold border whitespace-nowrap truncate ${
                tierFilter === item.value
                  ? item.value === "expert"
                    ? "bg-[#5A5475] text-white border-transparent"
                    : item.value === "advanced"
                    ? "bg-[#B85A3A] text-white border-transparent"
                    : item.value === "routine"
                    ? "bg-[#27493C] text-white border-transparent"
                    : "bg-[#3D6B59] text-white border-transparent"
                  : "bg-[#FAF7F0] text-[#242926] border-[#E2DAC8]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 部位篩選（選「暖身與緩和」時隱藏） */}
        {tierFilter !== "routine" && (
          <div className="flex flex-wrap gap-1.5">
            {[
              { value: "all" as const, label: t("lib_part_all") },
              { value: "lower_body" as const, label: t("lib_part_lower") },
              { value: "upper_body" as const, label: t("lib_part_upper") },
              { value: "core_balance" as const, label: t("lib_part_core") },
            ].map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPartFilter(p.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  partFilter === p.value
                    ? "bg-[#242926] text-white border-transparent"
                    : "bg-white text-[#555E58] border-[#E2DAC8]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* 卡片列表（基礎/進階/高階 30 項 ＋ 暖身/緩和 6 項） */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => {
              setActiveRoutine(null);
              setModalVisualMode("animated");
              setActiveExercise(ex);
            }}
            className="min-w-0 overflow-hidden rounded-3xl bg-white p-3 border border-[#E2DAC8] shadow-sm text-left flex flex-col gap-2 hover:border-[#3D6B59] transition"
          >
            {ex.image_path ? (
              <img
                src={ex.image_path}
                alt={ex.name_zh}
                className="w-full h-24 object-contain rounded-2xl bg-[#FAF7F0]"
              />
            ) : (
              <AnimatedExerciseVisual
                exerciseId={ex.id}
                tier={ex.tier}
                compact
                paused
                className="w-full h-24"
              />
            )}
            <div>
              <span
                className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${tierBadgeStyle(
                  ex.tier
                )}`}
              >
                {tierShortLabel(ex.tier)}・{ex.body_part_label_zh}
              </span>
              <h3 className="text-base font-extrabold text-[#242926] mt-1 leading-snug">
                {ex.order_no}. {ex.name_zh}
              </h3>
            </div>
          </button>
        ))}

        {showRoutines &&
          localizedRoutines.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setActiveExercise(null);
                setModalVisualMode("animated");
                setActiveRoutine(r);
              }}
              className="min-w-0 overflow-hidden rounded-3xl bg-white p-3 border border-[#E2DAC8] shadow-sm text-left flex flex-col gap-2 hover:border-[#3D6B59] transition"
            >
              <img
                src={r.image_path}
                alt={r.title}
                className="w-full h-24 object-contain rounded-2xl bg-[#FAF7F0]"
              />
              <div>
                <span
                  className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    r.phase === "warmup"
                      ? "bg-[#E3EEE8] text-[#27493C]"
                      : "bg-[#FFF1E6] text-[#9A4B26]"
                  }`}
                >
                  {r.phase === "warmup"
                    ? t("lib_phase_warmup")
                    : t("lib_phase_cooldown")}
                  ・{t("lib_sec_unit", { n: r.duration_sec })}
                </span>
                <h3 className="text-base font-extrabold text-[#242926] mt-1 leading-snug">
                  {r.order_no}. {r.title}
                </h3>
              </div>
            </button>
          ))}
      </div>

      {/* 動作詳情彈窗 */}
      {activeLocalized && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF7F0] p-5 border border-[#E2DAC8] shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold text-white ${
                    activeLocalized.tier === "expert"
                      ? "bg-[#5A5475]"
                      : activeLocalized.tier === "advanced"
                      ? "bg-[#B85A3A]"
                      : "bg-[#3D6B59]"
                  }`}
                >
                  {tierFullLabel(activeLocalized.tier)}・
                  {activeLocalized.body_part_label_zh}
                </span>
                <h2 className="text-2xl font-extrabold text-[#242926] mt-1">
                  {activeLocalized.name_zh}
                </h2>
                {lang === "zh-TW" && (
                  <p className="text-xs text-[#555E58]">
                    {activeLocalized.name_en}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  coachVoice.stop();
                  setActiveExercise(null);
                }}
                className="p-2 rounded-2xl bg-white border border-[#E2DAC8]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {activeLocalized.image_path && (
                    <>
                      <button
                        type="button"
                        onClick={() => setModalVisualMode("animated")}
                        className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                          modalVisualMode === "animated"
                            ? "bg-[#3D6B59] text-white border-transparent"
                            : "bg-white text-[#555E58] border-[#E2DAC8]"
                        }`}
                      >
                        {t("player_see_anim")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalVisualMode("image")}
                        className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                          modalVisualMode === "image"
                            ? "bg-[#3D6B59] text-white border-transparent"
                            : "bg-white text-[#555E58] border-[#E2DAC8]"
                        }`}
                      >
                        {t("player_see_image")}
                      </button>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={openZoomModal}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#F7E5DE] px-3 py-1 text-xs font-bold text-[#943E22] border border-[#B85A3A]/25"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  {t("lib_zoom_btn")}
                </button>
              </div>
              {modalVisualMode === "animated" || !activeLocalized.image_path ? (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={openZoomModal}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openZoomModal();
                  }}
                  className="cursor-zoom-in"
                >
                  <AnimatedExerciseVisual
                    exerciseId={activeLocalized.id}
                    tier={activeLocalized.tier}
                    tempoSec={activeLocalized.rep_tempo_sec}
                  />
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={openZoomModal}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openZoomModal();
                  }}
                  className="rounded-2xl bg-white p-2 border border-[#E2DAC8] cursor-zoom-in"
                >
                  <img
                    src={activeLocalized.image_path}
                    alt={activeLocalized.name_zh}
                    className="w-full max-h-48 object-contain rounded-xl"
                  />
                </div>
              )}
              <p className="text-[11px] font-medium text-[#555E58] text-center">
                {t("lib_tap_to_zoom")}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                metronomeAudio.unlock();
                coachVoice.speak(
                  `${activeLocalized.name_zh}. ${activeLocalized.instructions_zh}. ${t("lib_breathing")}${activeLocalized.breathing_cue_zh}`,
                  true,
                  preferences.voice_rate,
                  true,
                  lang
                );
              }}
              className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-bold text-base flex items-center justify-center gap-2"
            >
              <Volume2 className="w-5 h-5" />
              {t("lib_read_aloud")}
            </button>

            <div className="space-y-2.5 rounded-2xl bg-white p-4 border border-[#E2DAC8] text-sm leading-relaxed">
              <p>
                <strong className="text-[#3D6B59]">{t("lib_benefit")}</strong>
                {activeLocalized.benefit_zh}
              </p>
              <p>
                <strong className="text-[#3D6B59]">{t("lib_instructions")}</strong>
                {activeLocalized.instructions_zh}
              </p>
              <p>
                <strong className="text-[#3D6B59]">{t("lib_breathing")}</strong>
                {activeLocalized.breathing_cue_zh}
              </p>
              <p className="rounded-xl bg-[#FFF6EC] p-2.5 text-[#7C3419]">
                <strong>{t("lib_safety")}</strong>
                {activeLocalized.safety_tip_zh}
              </p>
            </div>

            {/* 三階段升降階跳轉卡 */}
            <div className="space-y-2">
              {downgradeTarget && (
                <button
                  type="button"
                  onClick={() => setActiveExercise(downgradeTarget)}
                  className="w-full rounded-2xl bg-white p-3.5 border border-[#E2DAC8] flex items-center justify-between text-left hover:border-[#3D6B59]"
                >
                  <div>
                    <p className="text-xs font-bold text-[#555E58]">
                      {t("lib_downgrade_card", {
                        tier: tierShortLabel(downgradeTarget.tier),
                      })}
                    </p>
                    <p className="text-base font-extrabold text-[#242926]">
                      {downgradeTarget.name_zh}
                    </p>
                  </div>
                  <ArrowDownCircle className="w-5 h-5 text-[#3D6B59]" />
                </button>
              )}
              {upgradeTarget && (
                <button
                  type="button"
                  onClick={() => setActiveExercise(upgradeTarget)}
                  className="w-full rounded-2xl bg-white p-3.5 border border-[#E2DAC8] flex items-center justify-between text-left hover:border-[#5A5475]"
                >
                  <div>
                    <p className="text-xs font-bold text-[#555E58]">
                      {t("lib_upgrade_card", {
                        tier: tierShortLabel(upgradeTarget.tier),
                      })}
                    </p>
                    <p className="text-base font-extrabold text-[#242926]">
                      {upgradeTarget.name_zh}
                    </p>
                  </div>
                  <ArrowUpCircle className="w-5 h-5 text-[#B85A3A]" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 暖身與緩和詳情彈窗 */}
      {activeRoutineLocalized && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF7F0] p-5 border border-[#E2DAC8] shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold text-white ${
                    activeRoutineLocalized.phase === "warmup"
                      ? "bg-[#3D6B59]"
                      : "bg-[#B85A3A]"
                  }`}
                >
                  {activeRoutineLocalized.phase === "warmup"
                    ? t("lib_phase_warmup")
                    : t("lib_phase_cooldown")}
                  ・{t("lib_sec_unit", { n: activeRoutineLocalized.duration_sec })}
                </span>
                <h2 className="text-2xl font-extrabold text-[#242926] mt-1">
                  {activeRoutineLocalized.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  coachVoice.stop();
                  setActiveRoutine(null);
                }}
                className="p-2 rounded-2xl bg-white border border-[#E2DAC8]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModalVisualMode("animated")}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                      modalVisualMode === "animated"
                        ? "bg-[#3D6B59] text-white border-transparent"
                        : "bg-white text-[#555E58] border-[#E2DAC8]"
                    }`}
                  >
                    {t("player_see_anim")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalVisualMode("image")}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                      modalVisualMode === "image"
                        ? "bg-[#3D6B59] text-white border-transparent"
                        : "bg-white text-[#555E58] border-[#E2DAC8]"
                    }`}
                  >
                    {t("player_see_image")}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={openZoomModal}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#F7E5DE] px-3 py-1 text-xs font-bold text-[#943E22] border border-[#B85A3A]/25"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  {t("lib_zoom_btn")}
                </button>
              </div>
              {modalVisualMode === "animated" ? (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={openZoomModal}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openZoomModal();
                  }}
                  className="cursor-zoom-in"
                >
                  <AnimatedExerciseVisual
                    exerciseId={null}
                    routineId={activeRoutineLocalized.id}
                    stepType={activeRoutineLocalized.phase}
                  />
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={openZoomModal}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openZoomModal();
                  }}
                  className="rounded-2xl bg-white p-2 border border-[#E2DAC8] cursor-zoom-in"
                >
                  <img
                    src={activeRoutineLocalized.image_path}
                    alt={activeRoutineLocalized.title}
                    className="w-full max-h-56 object-contain rounded-xl"
                  />
                </div>
              )}
              <p className="text-[11px] font-medium text-[#555E58] text-center">
                {t("lib_tap_to_zoom")}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                metronomeAudio.unlock();
                coachVoice.speak(
                  `${activeRoutineLocalized.title}. ${activeRoutineLocalized.description}. ${t("lib_breathing")}${activeRoutineLocalized.breathing_cue}`,
                  true,
                  preferences.voice_rate,
                  true,
                  lang
                );
              }}
              className="btn-senior w-full rounded-2xl bg-[#3D6B59] text-white font-bold text-base flex items-center justify-center gap-2"
            >
              <Volume2 className="w-5 h-5" />
              {t("lib_read_aloud")}
            </button>

            <div className="space-y-2.5 rounded-2xl bg-white p-4 border border-[#E2DAC8] text-sm leading-relaxed">
              <p>
                <strong className="text-[#3D6B59]">{t("lib_duration")}</strong>
                {t("lib_sec_unit", { n: activeRoutineLocalized.duration_sec })}
                <span className="mx-2 text-[#D5CCB8]">|</span>
                <strong className="text-[#3D6B59]">{t("lib_equipment")}</strong>
                {activeRoutineLocalized.equipment}
              </p>
              <p>
                <strong className="text-[#3D6B59]">{t("lib_instructions")}</strong>
                {activeRoutineLocalized.description}
              </p>
              <p>
                <strong className="text-[#3D6B59]">{t("lib_breathing")}</strong>
                {activeRoutineLocalized.breathing_cue}
              </p>
              <p className="rounded-xl bg-[#FFF6EC] p-2.5 text-[#7C3419]">
                <strong>{t("lib_safety")}</strong>
                {activeRoutineLocalized.safety_tip}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 全螢幕放大檢視燈箱（支援主訓練與暖身／緩和：動態示範／手冊原圖雙模式縮放與 0.5x 慢動作） */}
      {isZoomOpen && (activeLocalized || activeRoutineLocalized) && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-black/85 p-3">
          <div className="mx-auto flex h-full w-full max-w-lg flex-col rounded-3xl bg-[#FAF7F0] p-3.5 border border-[#E2DAC8] shadow-2xl space-y-2.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-extrabold text-[#242926] truncate">
                  {activeLocalized
                    ? activeLocalized.name_zh
                    : activeRoutineLocalized!.title}
                </h3>
                <p className="text-xs font-bold text-[#555E58]">
                  {activeLocalized
                    ? tierFullLabel(activeLocalized.tier)
                    : activeRoutineLocalized!.phase === "warmup"
                    ? t("lib_phase_warmup")
                    : t("lib_phase_cooldown")}
                  ・{Math.round(zoomScale * 100)}%
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(activeLocalized?.image_path ||
                  activeRoutineLocalized?.image_path) && (
                  <>
                    <button
                      type="button"
                      onClick={() => setModalVisualMode("animated")}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                        modalVisualMode === "animated"
                          ? "bg-[#3D6B59] text-white border-transparent"
                          : "bg-white text-[#555E58] border-[#E2DAC8]"
                      }`}
                    >
                      {t("player_see_anim")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalVisualMode("image")}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                        modalVisualMode === "image"
                          ? "bg-[#3D6B59] text-white border-transparent"
                          : "bg-white text-[#555E58] border-[#E2DAC8]"
                      }`}
                    >
                      {t("player_see_image")}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(false)}
                  className="p-2 rounded-xl bg-white border border-[#E2DAC8] text-[#242926]"
                  aria-label={t("lib_zoom_close")}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 可自由縮放捲動的檢視區 */}
            <div className="flex-1 min-h-0 overflow-auto rounded-2xl bg-white border border-[#E2DAC8] p-2">
              <div
                className="mx-auto flex items-center justify-center min-h-full transition-[width] duration-200"
                style={{ width: `${Math.round(zoomScale * 100)}%` }}
              >
                {modalVisualMode === "animated" ||
                !(
                  activeLocalized?.image_path ||
                  activeRoutineLocalized?.image_path
                ) ? (
                  activeLocalized ? (
                    <AnimatedExerciseVisual
                      exerciseId={activeLocalized.id}
                      tier={activeLocalized.tier}
                      tempoSec={activeLocalized.rep_tempo_sec}
                      speedMultiplier={zoomSlow ? 0.5 : 1}
                      paused={zoomPaused}
                      heightClass="max-h-none"
                      className="w-full aspect-[300/185]"
                    />
                  ) : (
                    <AnimatedExerciseVisual
                      exerciseId={null}
                      routineId={activeRoutineLocalized!.id}
                      stepType={activeRoutineLocalized!.phase}
                      speedMultiplier={zoomSlow ? 0.5 : 1}
                      paused={zoomPaused}
                      heightClass="max-h-none"
                      className="w-full aspect-[300/185]"
                    />
                  )
                ) : (
                  <img
                    src={
                      activeLocalized?.image_path ||
                      activeRoutineLocalized!.image_path
                    }
                    alt={
                      activeLocalized
                        ? activeLocalized.name_zh
                        : activeRoutineLocalized!.title
                    }
                    className="w-full h-auto object-contain rounded-xl"
                  />
                )}
              </div>
            </div>

            {/* 縮放倍率與慢動作／暫停控制列 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setZoomScale((s) => Math.max(1, Number((s - 0.5).toFixed(1))))
                  }
                  disabled={zoomScale <= 1}
                  className="p-2 rounded-xl bg-white border border-[#E2DAC8] text-[#242926] disabled:opacity-40"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E2DAC8] text-xs font-bold text-[#242926]"
                >
                  {t("lib_zoom_reset")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoomScale((s) => Math.min(2.5, Number((s + 0.5).toFixed(1))))
                  }
                  disabled={zoomScale >= 2.5}
                  className="p-2 rounded-xl bg-white border border-[#E2DAC8] text-[#242926] disabled:opacity-40"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              {(modalVisualMode === "animated" ||
                !(
                  activeLocalized?.image_path ||
                  activeRoutineLocalized?.image_path
                )) && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomPaused((p) => !p)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      zoomPaused
                        ? "bg-[#B85A3A] text-white border-transparent"
                        : "bg-white text-[#242926] border-[#E2DAC8]"
                    }`}
                  >
                    {zoomPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5" /> {t("player_resume")}
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" /> {t("player_pause")}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomSlow((s) => !s)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      zoomSlow
                        ? "bg-[#3D6B59] text-white border-transparent"
                        : "bg-white text-[#242926] border-[#E2DAC8]"
                    }`}
                  >
                    {zoomSlow ? t("lib_speed_slow") : t("lib_speed_normal")}
                  </button>
                </div>
              )}
            </div>

            {/* 動作要領與呼吸摘要 */}
            <div className="rounded-2xl bg-white p-2.5 border border-[#E2DAC8] text-xs space-y-1 max-h-24 overflow-y-auto">
              <p>
                <strong className="text-[#3D6B59]">{t("lib_breathing")}</strong>
                {activeLocalized
                  ? activeLocalized.breathing_cue_zh
                  : activeRoutineLocalized!.breathing_cue}
              </p>
              <p className="text-[#555E58]">
                {activeLocalized
                  ? activeLocalized.instructions_zh
                  : activeRoutineLocalized!.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

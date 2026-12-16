import React, { useMemo, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, Volume2, X } from "lucide-react";
import type {
  BodyPart,
  DifficultyTier,
  Exercise,
  UserPreferences,
} from "../core/types";
import { coachVoice } from "../services/coachVoice";
import { metronomeAudio } from "../services/metronomeAudio";
import { AnimatedExerciseVisual } from "./AnimatedExerciseVisual";
import { localizeExercise, useI18n } from "../i18n";

interface LibraryViewProps {
  exercises: Exercise[];
  preferences: UserPreferences;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  exercises,
  preferences,
}) => {
  const { lang, t } = useI18n();
  const [tierFilter, setTierFilter] = useState<"all" | DifficultyTier>("all");
  const [partFilter, setPartFilter] = useState<"all" | BodyPart>("all");
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [modalVisualMode, setModalVisualMode] = useState<"animated" | "image">(
    "animated"
  );

  const localizedExercises = useMemo(
    () => exercises.map((ex) => localizeExercise(ex, lang)),
    [exercises, lang]
  );

  const activeLocalized = useMemo(
    () =>
      activeExercise
        ? localizedExercises.find((e) => e.id === activeExercise.id) ??
          localizeExercise(activeExercise, lang)
        : null,
    [activeExercise, localizedExercises, lang]
  );

  const filtered = useMemo(() => {
    return localizedExercises.filter((ex) => {
      if (tierFilter !== "all" && ex.tier !== tierFilter) return false;
      if (partFilter !== "all" && ex.body_part !== partFilter) return false;
      return true;
    });
  }, [localizedExercises, tierFilter, partFilter]);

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

        {/* 難度篩選 */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "all" as const, label: t("lib_all") },
            { value: "basic" as const, label: t("lib_basic") },
            { value: "advanced" as const, label: t("lib_adv") },
            { value: "expert" as const, label: t("lib_expert") },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setTierFilter(item.value)}
              className={`py-2.5 rounded-xl text-xs font-bold border ${
                tierFilter === item.value
                  ? item.value === "expert"
                    ? "bg-[#5A5475] text-white border-transparent"
                    : item.value === "advanced"
                    ? "bg-[#B85A3A] text-white border-transparent"
                    : "bg-[#3D6B59] text-white border-transparent"
                  : "bg-[#FAF7F0] text-[#242926] border-[#E2DAC8]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 部位篩選 */}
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
      </header>

      {/* 卡片列表（基礎/進階/高階全 30 項） */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => {
              setModalVisualMode("animated");
              setActiveExercise(ex);
            }}
            className="rounded-3xl bg-white p-3 border border-[#E2DAC8] shadow-sm text-left flex flex-col gap-2 hover:border-[#3D6B59] transition"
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
              {activeLocalized.image_path && (
                <div className="flex justify-end gap-1.5">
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
              )}
              {modalVisualMode === "animated" || !activeLocalized.image_path ? (
                <AnimatedExerciseVisual
                  exerciseId={activeLocalized.id}
                  tier={activeLocalized.tier}
                  tempoSec={activeLocalized.rep_tempo_sec}
                />
              ) : (
                <div className="rounded-2xl bg-white p-2 border border-[#E2DAC8]">
                  <img
                    src={activeLocalized.image_path}
                    alt={activeLocalized.name_zh}
                    className="w-full max-h-48 object-contain rounded-xl"
                  />
                </div>
              )}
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
    </div>
  );
};

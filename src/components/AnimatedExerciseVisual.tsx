import React, { useEffect, useState } from "react";
import type { DifficultyTier } from "../core/types";
import { useI18n, localizeSideBadge } from "../i18n";

interface AnimatedExerciseVisualProps {
  exerciseId: string | null;
  routineId?: string | null;
  stepType?: string;
  tier?: DifficultyTier;
  sideLabel?: string | null;
  paused?: boolean;
  compact?: boolean;
  tempoSec?: number;
  className?: string;
}

/**
 * 30 項動作（基礎 10 ＋ 進階 10 ＋ 高階 10）與 6 項暖身／緩和伸展的 60fps 動態關節示範元件
 * 支援左右交替雙半週期動作、單邊換邊鏡像翻轉，並於角落明確提示目前動作側。
 */
export const AnimatedExerciseVisual: React.FC<AnimatedExerciseVisualProps> = ({
  exerciseId,
  routineId = null,
  stepType = "exercise_rep",
  tier = "basic",
  sideLabel = null,
  paused = false,
  compact = false,
  tempoSec = 3.5,
  className = "",
}) => {
  const { lang, t } = useI18n();
  const [phase, setPhase] = useState(0); // 0..1 週期循環

  // 交替動作使用較完整雙拍週期以便看清換邊
  const id = routineId || exerciseId || stepType;
  const isAlternatingOrDual = [
    "basic_09",
    "basic_10",
    "adv_03",
    "adv_04",
    "adv_10",
    "expert_04",
    "expert_09",
    "expert_10",
    "warmup_march",
    "warmup_ankle_leg",
    "cooldown_calf",
    "cooldown_glute",
  ].includes(id);

  const isUnilateral = [
    "basic_03",
    "basic_04",
    "adv_02",
    "adv_05",
    "expert_01",
    "expert_02",
    "expert_03",
    "expert_05",
  ].includes(id);

  const effectiveCycleSec =
    isAlternatingOrDual || (isUnilateral && !sideLabel)
      ? Math.max(4.4, tempoSec * 1.4)
      : Math.max(2.2, tempoSec);

  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    const cycleMs = effectiveCycleSec * 1000;
    const start = performance.now() - phase * cycleMs;

    const tick = (now: number) => {
      const elapsed = (now - start) % cycleMs;
      setPhase(elapsed / cycleMs);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, effectiveCycleSec, id]);

  // 單拍來回波形 0 -> 1 -> 0
  const pingPong = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
  // 雙半週期左右交替波形：前半週期 activeA=0..1..0，後半週期 activeB=0..1..0
  const isSecondHalf = phase >= 0.5;
  const halfPhase = isSecondHalf ? (phase - 0.5) * 2 : phase * 2;
  const halfPulse = 0.5 - 0.5 * Math.cos(halfPhase * Math.PI * 2);
  const activeLeft = !isSecondHalf ? halfPulse : 0;
  const activeRight = isSecondHalf ? halfPulse : 0;
  const altWave = Math.sin(phase * Math.PI * 2);

  // 決定單邊動作是否鏡像翻轉
  const isRightSide = Boolean(
    sideLabel && (sideLabel.includes("右") || sideLabel.toLowerCase().includes("right"))
  );
  const isLeftSide = Boolean(
    sideLabel && (sideLabel.includes("左") || sideLabel.toLowerCase().includes("left"))
  );
  const mirrorX = isUnilateral && (sideLabel ? isRightSide : isSecondHalf);

  const resolvedTier: DifficultyTier = exerciseId?.startsWith("expert_")
    ? "expert"
    : exerciseId?.startsWith("adv_")
    ? "advanced"
    : exerciseId?.startsWith("basic_")
    ? "basic"
    : tier;

  const shirtColor =
    resolvedTier === "expert"
      ? "#5A5475"
      : resolvedTier === "advanced"
      ? "#C86747"
      : "#4E826E";
  const arrowColor =
    resolvedTier === "expert"
      ? "#5A5475"
      : resolvedTier === "advanced"
      ? "#B85A3A"
      : "#3D6B59";

  const pantsColor = "#3A4652";
  const pantsAlt = "#607080";
  const skinColor = "#F2C6A0";
  const skinAlt = "#D9A982";
  const hairColor = "#5B4334";
  const chairWood = "#A9825A";
  const chairSeat = "#E8DCC8";
  const matColor = "#8DB39A";
  const wallColor = "#D8CFC0";

  // 計算換邊／交替提示徽章文字
  const getSideBadgeText = (): string | null => {
    if (isUnilateral) {
      if (isRightSide) return localizeSideBadge("right_active", lang);
      if (isLeftSide) return localizeSideBadge("left_active", lang);
      return localizeSideBadge(isSecondHalf ? "demo_right" : "demo_left", lang);
    }
    switch (id) {
      case "basic_09":
        return localizeSideBadge(isSecondHalf ? "bird_dog_b" : "bird_dog_a", lang);
      case "basic_10":
        return localizeSideBadge(isSecondHalf ? "dead_bug_b" : "dead_bug_a", lang);
      case "adv_03":
        return localizeSideBadge(isSecondHalf ? "rev_lunge_r" : "rev_lunge_l", lang);
      case "adv_04":
      case "expert_04":
        return localizeSideBadge(isSecondHalf ? "side_lunge_r" : "side_lunge_l", lang);
      case "adv_10":
      case "expert_10":
        return localizeSideBadge(isSecondHalf ? "climber_r" : "climber_l", lang);
      case "expert_09":
        return localizeSideBadge(isSecondHalf ? "plank_lift_r" : "plank_lift_l", lang);
      case "warmup_march":
        return localizeSideBadge(isSecondHalf ? "march_r" : "march_l", lang);
      case "warmup_ankle_leg":
        return localizeSideBadge(isSecondHalf ? "ankle_r" : "ankle_l", lang);
      case "cooldown_calf":
        return localizeSideBadge(isSecondHalf ? "calf_r" : "calf_l", lang);
      case "cooldown_glute":
        return localizeSideBadge(isSecondHalf ? "glute_r" : "glute_l", lang);
      default:
        return null;
    }
  };

  const renderHead = (cx: number, cy: number, facingRight = true) => (
    <g>
      <path
        d={
          facingRight
            ? `M ${cx - 8} ${cy - 3} Q ${cx - 19} ${cy - 2} ${cx - 18} ${cy + 9}`
            : `M ${cx + 8} ${cy - 3} Q ${cx + 19} ${cy - 2} ${cx + 18} ${cy + 9}`
        }
        fill="none"
        stroke={hairColor}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="10.5" fill={skinColor} stroke="#333" strokeWidth="1.6" />
      <path
        d={`M ${cx - 10.5} ${cy - 2} A 10.5 10.5 0 0 1 ${cx + 10.5} ${cy - 2} Q ${cx} ${cy - 9} ${cx - 10.5} ${cy - 2}`}
        fill={hairColor}
      />
    </g>
  );

  const renderChair = (x: number, y: number, facingRight = true) => (
    <g>
      {facingRight ? (
        <rect x={x - 22} y={y - 36} width="7" height="38" rx="3" fill={chairWood} stroke="#4A3828" strokeWidth="1.4" />
      ) : (
        <rect x={x + 15} y={y - 36} width="7" height="38" rx="3" fill={chairWood} stroke="#4A3828" strokeWidth="1.4" />
      )}
      <rect x={x - 22} y={y} width="44" height="8" rx="3" fill={chairSeat} stroke="#4A3828" strokeWidth="1.4" />
      <line x1={x - 16} y1={y + 8} x2={x - 18} y2={y + 38} stroke={chairWood} strokeWidth="4.5" strokeLinecap="round" />
      <line x1={x + 16} y1={y + 8} x2={x + 18} y2={y + 38} stroke={chairWood} strokeWidth="4.5" strokeLinecap="round" />
    </g>
  );

  const renderScene = () => {
    switch (id) {
      // ================ 暖身 3 步驟 ================
      case "warmup_march": {
        const lLift = activeLeft * 26;
        const rLift = activeRight * 26;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="52" ry="6" fill="#E5DEC9" />
            {/* 左腿（交替抬膝） */}
            <path d={`M 142 108 L ${132 - lLift * 0.2} ${138 - lLift} L ${138 - lLift * 0.2} ${165 - lLift * 0.7}`} fill="none" stroke={!isSecondHalf ? arrowColor : pantsColor} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            {/* 右腿 */}
            <path d={`M 158 108 L ${168 + rLift * 0.2} ${138 - rLift} L ${162 + rLift * 0.2} ${165 - rLift * 0.7}`} fill="none" stroke={isSecondHalf ? arrowColor : pantsAlt} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="137" y="62" width="26" height="50" rx="10" fill={shirtColor} />
            {/* 對側擺臂 */}
            <line x1="137" y1="70" x2={118} y2={98 - rLift * 0.7} stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            <line x1="163" y1="70" x2={182} y2={98 - lLift * 0.7} stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            {renderHead(150, 44, true)}
          </g>
        );
      }

      case "warmup_shoulder": {
        const ang = phase * Math.PI * 2;
        const r = 13;
        const dx = Math.cos(ang) * r;
        const dy = Math.sin(ang) * r;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="48" ry="6" fill="#E5DEC9" />
            <line x1="142" y1="112" x2="140" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="158" y1="112" x2="160" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <rect x="137" y="64" width="26" height="50" rx="10" fill={shirtColor} />
            {/* 雙肘繞大圈 */}
            <circle cx="116" cy="74" r="14" fill="none" stroke={arrowColor} strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="184" cy="74" r="14" fill="none" stroke={arrowColor} strokeWidth="2" strokeDasharray="4 3" />
            <path d={`M 137 72 L ${116 + dx} ${74 + dy} L 136 66`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M 163 72 L ${184 - dx} ${74 + dy} L 164 66`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(150, 46, true)}
          </g>
        );
      }

      case "warmup_ankle_leg": {
        const kickL = activeLeft * 26;
        const kickR = activeRight * 26;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="56" ry="6" fill="#E5DEC9" />
            {renderChair(192, 130, true)}
            <line x1="140" y1="106" x2={140 + kickL * 0.9} y2={165 - kickL * 0.45} stroke={!isSecondHalf ? arrowColor : pantsColor} strokeWidth="10" strokeLinecap="round" />
            <line x1="146" y1="106" x2={146 + kickR * 0.9} y2={165 - kickR * 0.45} stroke={isSecondHalf ? arrowColor : pantsAlt} strokeWidth="10" strokeLinecap="round" />
            <line x1="143" y1="104" x2="145" y2="62" stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d="M 148 66 L 163 82 L 173 94" fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="173" cy="94" r="4" fill={skinColor} stroke="#333" strokeWidth="1.2" />
            {renderHead(145, 44, true)}
            <circle cx="158" cy="158" r="9" fill="none" stroke={arrowColor} strokeWidth="2" strokeDasharray="3 3" />
          </g>
        );
      }

      // ================ 緩和伸展 3 步驟 ================
      case "cooldown_calf": {
        const stretch = isSecondHalf ? activeRight : activeLeft;
        const lean = stretch * 10;
        return (
          <g>
            <rect x="206" y="24" width="12" height="148" rx="3" fill={wallColor} stroke="#BEB3A0" strokeWidth="1.5" />
            <ellipse cx="145" cy="170" rx="58" ry="6" fill="#E5DEC9" />
            {/* 前屈膝腿 vs 後腳踩實拉伸小腿 */}
            <path d={`M 148 106 L ${168 + lean} 134 L 168 165`} fill="none" stroke={isSecondHalf ? pantsAlt : pantsColor} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="144" y1="106" x2={104 - lean * 0.4} y2="165" stroke={arrowColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="146" y1="106" x2={164 + lean * 0.6} y2="68" stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M ${164 + lean * 0.6} 70 L 204 78`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            {renderHead(168 + lean * 0.6, 50, true)}
          </g>
        );
      }

      case "cooldown_glute": {
        const hugL = activeLeft * 22;
        const hugR = activeRight * 22;
        const lift = Math.max(hugL, hugR);
        return (
          <g>
            <ellipse cx="150" cy="170" rx="56" ry="6" fill="#E5DEC9" />
            {renderChair(136, 130, true)}
            {/* 支撐腳踩地 */}
            <path d="M 142 126 L 172 130 L 174 166" fill="none" stroke={pantsAlt} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            {/* 抱起的單膝 */}
            <path d={`M 142 126 L ${168 - lift * 0.4} ${126 - lift * 1.1} L ${166 - lift * 0.5} ${160 - lift * 0.9}`} fill="none" stroke={arrowColor} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="138" y1="124" x2="136" y2="74" stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M 140 78 L 154 ${102 - lift * 0.5} L ${166 - lift * 0.4} ${122 - lift * 1.0}`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(136, 56, true)}
          </g>
        );
      }

      case "cooldown_chest": {
        const open = pingPong * 14;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="48" ry="6" fill="#E5DEC9" />
            <circle cx="150" cy="84" r={22 + open * 0.8} fill={arrowColor} fillOpacity="0.14" />
            <line x1="142" y1="112" x2="140" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="158" y1="112" x2="160" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <rect x="137" y="64" width="26" height="50" rx="10" fill={shirtColor} />
            {/* 雙手背後互扣往後延伸 */}
            <path d={`M 142 72 L ${132 - open * 0.5} ${96 + open * 0.3} L 150 ${106 + open * 0.2}`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            <path d={`M 158 72 L ${168 + open * 0.5} ${96 + open * 0.3} L 150 ${106 + open * 0.2}`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            {renderHead(150, 46, true)}
          </g>
        );
      }

      // ================ 基礎 & 進階 & 高階 30 項動作 ================

      // 1. 椅子坐站 / 徒手深蹲
      case "basic_01":
      case "adv_01": {
        const isChair = id === "basic_01";
        const squat = pingPong;
        const hipX = 148 - squat * 18;
        const hipY = 104 + squat * 26;
        const shoulderX = hipX + 6 + squat * 10;
        const shoulderY = hipY - 38 + squat * 4;
        const kneeX = 166 + squat * 6;
        const kneeY = 132 + squat * 4;
        return (
          <g>
            <ellipse cx="155" cy="170" rx="58" ry="6" fill="#E5DEC9" />
            {isChair && renderChair(122, 130, true)}
            <path d={`M ${hipX} ${hipY} L ${kneeX} ${kneeY} L 160 166`} fill="none" stroke={pantsColor} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="165" cy="168" rx="10" ry="4.5" fill="#F5F5F5" stroke="#333" strokeWidth="1.4" />
            <line x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <line x1={shoulderX} y1={shoulderY + 2} x2={shoulderX + 36 + squat * 8} y2={shoulderY + 4 - squat * 4} stroke={skinColor} strokeWidth="7" strokeLinecap="round" />
            {renderHead(shoulderX + 2, shoulderY - 16, true)}
            <path d={`M 108 ${105 + squat * 12} L 108 ${85 + squat * 12}`} stroke={arrowColor} strokeWidth="2.5" strokeLinecap="round" />
            <polygon points={`108,${80 + squat * 12} 103,${88 + squat * 12} 113,${88 + squat * 12}`} fill={arrowColor} />
          </g>
        );
      }

      // 高階 1. 保加利亞分腿蹲（單邊，支援左右鏡像）
      case "expert_01": {
        const dip = pingPong * 22;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="64" ry="6" fill="#E5DEC9" />
            {renderChair(104, 130, true)}
            {/* 後腳背搭在椅面 */}
            <path d={`M 148 ${106 + dip} L 126 ${132 + dip * 0.5} L 106 128`} fill="none" stroke={pantsAlt} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
            {/* 前腳支撐下蹲 */}
            <path d={`M 152 ${106 + dip} L ${174 + dip * 0.3} ${134 + dip * 0.3} L 176 165`} fill="none" stroke={pantsColor} strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="150" y1={104 + dip} x2="152" y2={62 + dip} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M 152 ${68 + dip} L 140 ${88 + dip} L 148 ${98 + dip}`} fill="none" stroke={skinColor} strokeWidth="6" strokeLinecap="round" />
            {renderHead(152, 44 + dip, true)}
          </g>
        );
      }

      // 2. 扶椅踮腳尖 / 單腳踮腳尖 / 高階慢放單腳踮腳尖
      case "basic_02":
      case "adv_02":
      case "expert_02": {
        const lift = pingPong * 13;
        const isSingle = id !== "basic_02";
        return (
          <g>
            <ellipse cx="150" cy="170" rx="56" ry="6" fill="#E5DEC9" />
            {renderChair(192, 130, true)}
            <line x1="138" y1={106 - lift} x2="138" y2={164 - lift} stroke={pantsColor} strokeWidth="12" strokeLinecap="round" />
            <path d={`M 134 ${164 - lift} L 148 168`} stroke="#F5F5F5" strokeWidth="6" strokeLinecap="round" />
            {isSingle && (
              <path d={`M 136 ${106 - lift} L 122 ${134 - lift} L 112 ${144 - lift}`} fill="none" stroke={pantsAlt} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
            )}
            <line x1="138" y1={104 - lift} x2="140" y2={62 - lift} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M 142 ${66 - lift} L 160 ${83 - lift * 0.45} L 173 94`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="173" cy="94" r="4" fill={skinColor} stroke="#333" strokeWidth="1.2" />
            {renderHead(140, 44 - lift, true)}
          </g>
        );
      }

      // 3. 扶椅側抬腿（單邊）
      case "basic_03": {
        const swing = pingPong * 34;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="58" ry="6" fill="#E5DEC9" />
            {renderChair(104, 130, false)}
            <line x1="152" y1="104" x2="152" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <ellipse cx="152" cy="168" rx="9" ry="4" fill="#F5F5F5" stroke="#333" strokeWidth="1.3" />
            <line x1="160" y1="104" x2={164 + swing} y2={162 - swing * 0.65} stroke={arrowColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="156" y1="104" x2="156" y2="62" stroke={shirtColor} strokeWidth="19" strokeLinecap="round" />
            <path d="M 148 66 L 132 82 L 122 94" fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="122" cy="94" r="4" fill={skinColor} stroke="#333" strokeWidth="1.2" />
            <line x1="164" y1="66" x2="174" y2="96" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            {renderHead(156, 44, true)}
          </g>
        );
      }

      // 4. 扶椅後抬腿（單邊）
      case "basic_04": {
        const kick = pingPong * 32;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="58" ry="6" fill="#E5DEC9" />
            {renderChair(192, 130, true)}
            <line x1="146" y1="104" x2="146" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <ellipse cx="150" cy="168" rx="9" ry="4" fill="#F5F5F5" stroke="#333" strokeWidth="1.3" />
            <line x1="142" y1="104" x2={134 - kick} y2={162 - kick * 0.7} stroke={arrowColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="146" y1="104" x2="148" y2="62" stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d="M 150 66 L 163 82 L 173 94" fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="173" cy="94" r="4" fill={skinColor} stroke="#333" strokeWidth="1.2" />
            {renderHead(148, 44, true)}
          </g>
        );
      }

      // 5. 微蹲靜止
      case "basic_05": {
        const pulse = pingPong * 3;
        return (
          <g>
            <rect x="92" y="24" width="12" height="148" rx="3" fill={wallColor} stroke="#BEB3A0" strokeWidth="1.5" />
            <ellipse cx="145" cy="170" rx="48" ry="6" fill="#E5DEC9" />
            <circle cx="116" cy="95" r={18 + pulse * 2.5} fill={arrowColor} fillOpacity="0.14" />
            <path d={`M 114 ${118 + pulse} L 148 ${124 + pulse} L 148 166`} fill="none" stroke={pantsColor} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="154" cy="168" rx="10" ry="4.5" fill="#F5F5F5" stroke="#333" strokeWidth="1.4" />
            <line x1="112" y1={118 + pulse} x2="112" y2={74 + pulse} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M 115 ${78 + pulse} L 126 102 L 136 112`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            {renderHead(114, 56 + pulse, true)}
          </g>
        );
      }

      // 6. 靠牆伏地挺身
      case "basic_06": {
        const lean = pingPong * 16;
        const shX = 166 + lean;
        const shY = 74 + lean * 0.25;
        return (
          <g>
            <rect x="206" y="22" width="12" height="150" rx="3" fill={wallColor} stroke="#BEB3A0" strokeWidth="1.5" />
            <ellipse cx="136" cy="170" rx="52" ry="6" fill="#E5DEC9" />
            <line x1="108" y1="164" x2={shX} y2={shY} stroke={pantsColor} strokeWidth="12" strokeLinecap="round" />
            <line x1="138" y1="118" x2={shX} y2={shY} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M ${shX} ${shY + 2} L ${shX + 16 - lean * 0.4} ${shY + 12} L 204 82`} fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(shX + 6, shY - 16, true)}
          </g>
        );
      }

      // 7. W 字背肌收縮
      case "basic_07": {
        const squeeze = pingPong;
        const elbowDx = squeeze * 12;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="48" ry="6" fill="#E5DEC9" />
            <line x1="142" y1="114" x2="140" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="158" y1="114" x2="160" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <rect x="137" y="64" width="26" height="52" rx="10" fill={shirtColor} />
            <path d={`M 137 72 L ${112 + elbowDx * 0.4} ${88 + squeeze * 6} L ${104 + elbowDx * 0.3} ${54 + squeeze * 4}`} fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M 163 72 L ${188 - elbowDx * 0.4} ${88 + squeeze * 6} L ${196 - elbowDx * 0.3} ${54 + squeeze * 4}`} fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(150, 46, true)}
            <path d="M 122 82 L 134 82" stroke={arrowColor} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 178 82 L 166 82" stroke={arrowColor} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      }

      // 8. 徒手肩推
      case "basic_08": {
        const push = pingPong;
        const handY = 66 - push * 38;
        const elbowY = 82 - push * 30;
        const elbowXOffset = 28 - push * 10;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="48" ry="6" fill="#E5DEC9" />
            <line x1="142" y1="114" x2="140" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="158" y1="114" x2="160" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <rect x="137" y="64" width="26" height="52" rx="10" fill={shirtColor} />
            <path d={`M 137 72 L ${150 - elbowXOffset} ${elbowY} L ${150 - 20} ${handY}`} fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M 163 72 L ${150 + elbowXOffset} ${elbowY} L ${150 + 20} ${handY}`} fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(150, 48, true)}
            <path d={`M 110 70 L 110 ${42 - push * 12}`} stroke={arrowColor} strokeWidth="2.5" strokeLinecap="round" />
            <polygon points={`110,${36 - push * 12} 105,${44 - push * 12} 115,${44 - push * 12}`} fill={arrowColor} />
          </g>
        );
      }

      // 9. 鳥狗式（扶椅版，明顯雙半週期左右交替！）
      case "basic_09": {
        const extA = activeLeft; // 右手＋左腳
        const extB = activeRight; // 左手＋右腳
        return (
          <g>
            <ellipse cx="150" cy="170" rx="76" ry="6" fill="#E5DEC9" />
            {renderChair(200, 130, false)}
            {/* 左腳（前半週期往後伸，後半週期站地） */}
            <line
              x1="128"
              y1="100"
              x2={126 - extA * 54}
              y2={165 - extA * 71}
              stroke={!isSecondHalf ? arrowColor : pantsColor}
              strokeWidth="10.5"
              strokeLinecap="round"
            />
            {/* 右腳（後半週期往後伸，前半週期站地） */}
            <line
              x1="126"
              y1="100"
              x2={132 - extB * 54}
              y2={165 - extB * 71}
              stroke={isSecondHalf ? arrowColor : pantsAlt}
              strokeWidth="10"
              strokeLinecap="round"
            />
            {/* 水平軀幹 */}
            <line x1="126" y1="98" x2="176" y2="94" stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            {/* 支撐／延伸手（前後輪流伸出） */}
            <line
              x1="176"
              y1="94"
              x2={188 + extA * 38}
              y2={128 - extA * 38}
              stroke={!isSecondHalf ? arrowColor : skinColor}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <line
              x1="176"
              y1="96"
              x2={184 + extB * 38}
              y2={128 - extB * 38}
              stroke={isSecondHalf ? arrowColor : skinAlt}
              strokeWidth="6"
              strokeLinecap="round"
            />
            {renderHead(186, 78, true)}
          </g>
        );
      }

      // 10. 死蟲式（仰躺版，明顯雙半週期對側交替！）
      case "basic_10": {
        const reachA = activeLeft;
        const reachB = activeRight;
        return (
          <g>
            <rect x="52" y="156" width="196" height="10" rx="5" fill={matColor} stroke="#5F806B" strokeWidth="1.4" />
            <line x1="114" y1="146" x2="176" y2="146" stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            {renderHead(192, 142, false)}
            {/* 雙腿交替往下伸直點地 */}
            <path
              d={`M 114 146 L ${102 - reachA * 32} ${118 + reachA * 30} L ${78 - reachA * 22} ${120 + reachA * 30}`}
              fill="none"
              stroke={!isSecondHalf ? arrowColor : pantsColor}
              strokeWidth="10.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={`M 114 148 L ${106 - reachB * 32} ${118 + reachB * 30} L ${84 - reachB * 22} ${120 + reachB * 30}`}
              fill="none"
              stroke={isSecondHalf ? arrowColor : pantsAlt}
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* 雙手交替往頭頂延伸 */}
            <line
              x1="172"
              y1="142"
              x2={172 + reachA * 42}
              y2={106 + reachA * 36}
              stroke={!isSecondHalf ? arrowColor : skinColor}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <line
              x1="175"
              y1="144"
              x2={176 + reachB * 42}
              y2={108 + reachB * 36}
              stroke={isSecondHalf ? arrowColor : skinAlt}
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>
        );
      }

      // 進階 3. 後跨弓箭步（雙半週期清楚呈現左腳後跨 ↔ 右腳後跨）
      case "adv_03": {
        const dipL = activeLeft;
        const dipR = activeRight;
        const dip = Math.max(dipL, dipR);
        const yDrop = dip * 22;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="68" ry="6" fill="#E5DEC9" />
            {/* 當做左腳後跨時，右腳在前、左腳往後跨（深色高亮） */}
            {!isSecondHalf ? (
              <>
                <path d={`M 148 ${106 + yDrop} L ${166 + dipL * 8} ${134 + yDrop * 0.4} L 166 165`} fill="none" stroke={pantsAlt} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
                <path d={`M 146 ${106 + yDrop} L ${122 - dipL * 16} ${136 + yDrop * 0.8} L ${108 - dipL * 16} 165`} fill="none" stroke={arrowColor} strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
              </>
            ) : (
              <>
                <path d={`M 148 ${106 + yDrop} L ${132 - dipR * 8} ${134 + yDrop * 0.4} L 132 165`} fill="none" stroke={pantsAlt} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
                <path d={`M 150 ${106 + yDrop} L ${174 + dipR * 16} ${136 + yDrop * 0.8} L ${188 + dipR * 16} 165`} fill="none" stroke={arrowColor} strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
            <line x1="148" y1={106 + yDrop} x2="148" y2={62 + yDrop} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M 148 ${70 + yDrop} L 136 ${88 + yDrop} L 146 ${100 + yDrop}`} fill="none" stroke={skinColor} strokeWidth="6" strokeLinecap="round" />
            {renderHead(148, 44 + yDrop, !isSecondHalf)}
          </g>
        );
      }

      // 高階 3. 後跨弓箭步提膝（單邊動作：後跨下蹲 → 前腳推起高抬膝）
      case "expert_03": {
        // 0..0.5 後跨下蹲，0.5..1 站起高抬膝
        const lunge = !isSecondHalf ? halfPulse : 0;
        const kneeDrive = isSecondHalf ? halfPulse : 0;
        const yDrop = lunge * 20;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="68" ry="6" fill="#E5DEC9" />
            {/* 支撐前腳 */}
            <path d={`M 148 ${106 + yDrop} L ${162 + lunge * 6} ${134 + yDrop * 0.4} L 160 165`} fill="none" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            {/* 後跨／高抬膝腳 */}
            <path
              d={`M 146 ${106 + yDrop} L ${128 - lunge * 18 + kneeDrive * 52} ${138 + lunge * 12 - kneeDrive * 46} L ${118 - lunge * 18 + kneeDrive * 62} ${165 - kneeDrive * 34}`}
              fill="none"
              stroke={arrowColor}
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="148" y1={106 + yDrop} x2="148" y2={62 + yDrop} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <line x1="150" y1={68 + yDrop} x2={166} y2={88 + yDrop - kneeDrive * 16} stroke={skinColor} strokeWidth="6" strokeLinecap="round" />
            {renderHead(148, 44 + yDrop, true)}
          </g>
        );
      }

      // 進階 4 & 高階 4. 側弓箭步 / 滑步側弓箭步交替（明確左右跨步交替）
      case "adv_04":
      case "expert_04": {
        const shift = isSecondHalf ? activeRight * 30 : -activeLeft * 30;
        const bend = Math.max(activeLeft, activeRight) * (id === "expert_04" ? 18 : 14);
        return (
          <g>
            <ellipse cx="150" cy="170" rx="78" ry="6" fill="#E5DEC9" />
            <path d={`M ${150 + shift} ${102 + bend} L 110 164`} fill="none" stroke={!isSecondHalf ? arrowColor : pantsAlt} strokeWidth="11" strokeLinecap="round" />
            <path d={`M ${150 + shift} ${102 + bend} L 190 164`} fill="none" stroke={isSecondHalf ? arrowColor : pantsColor} strokeWidth="11" strokeLinecap="round" />
            <line x1={150 + shift} y1={102 + bend} x2={150 + shift} y2={60 + bend} stroke={shirtColor} strokeWidth="20" strokeLinecap="round" />
            <path d={`M ${142 + shift} ${68 + bend} L ${150 + shift} ${88 + bend} L ${158 + shift} ${68 + bend}`} fill="none" stroke={skinColor} strokeWidth="6" strokeLinecap="round" />
            {renderHead(150 + shift, 44 + bend, true)}
          </g>
        );
      }

      // 進階 5 & 高階 5. 單腳臀橋 / 高架單腳臀橋（單邊）
      case "adv_05":
      case "expert_05": {
        const isElevated = id === "expert_05";
        const lift = pingPong * 22;
        return (
          <g>
            <rect x="44" y="156" width="212" height="10" rx="5" fill={matColor} stroke="#5F806B" strokeWidth="1.4" />
            {isElevated && renderChair(196, 126, false)}
            <path
              d={
                isElevated
                  ? `M 142 ${146 - lift} L 170 ${126 - lift * 0.4} L 184 126`
                  : `M 144 ${146 - lift} L 174 ${132 - lift * 0.4} L 182 156`
              }
              fill="none"
              stroke={pantsColor}
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="144" y1={146 - lift} x2="202" y2={92 - lift * 0.8} stroke={arrowColor} strokeWidth="10" strokeLinecap="round" />
            <line x1="94" y1="148" x2="146" y2={146 - lift} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            {renderHead(76, 144, true)}
          </g>
        );
      }

      // 進階 6 & 高階 6. 跪姿伏地挺身 / 標準伏地挺身
      case "adv_06":
      case "expert_06": {
        const isStandard = id === "expert_06";
        const down = pingPong * 20;
        return (
          <g>
            <rect x="52" y="156" width="196" height="10" rx="5" fill={matColor} stroke="#5F806B" strokeWidth="1.4" />
            {isStandard ? (
              <line x1="76" y1="152" x2="124" y2={132 + down * 0.4} stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            ) : (
              <path d="M 88 152 L 110 152 L 106 126" fill="none" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            )}
            <line x1={isStandard ? 120 : 108} y1={isStandard ? 132 + down * 0.4 : 138} x2="188" y2={106 + down} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M 186 ${108 + down} L 178 ${132 + down * 0.5} L 192 154`} fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(202, 96 + down, true)}
          </g>
        );
      }

      // 進階 7 & 高階 7. 俯臥超人式 / 超人式 Y-T-W 複合背肌
      case "adv_07":
      case "expert_07": {
        const arch = pingPong * 18;
        return (
          <g>
            <rect x="52" y="156" width="196" height="10" rx="5" fill={matColor} stroke="#5F806B" strokeWidth="1.4" />
            <line x1="142" y1="148" x2="82" y2={148 - arch} stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="138" y1="148" x2="190" y2={144 - arch} stroke={shirtColor} strokeWidth="17" strokeLinecap="round" />
            <path
              d={
                id === "expert_07"
                  ? `M 184 ${140 - arch} L ${204 - pingPong * 16} ${124 - arch * 1.1} L ${222 - pingPong * 18} ${112 - arch * 1.2}`
                  : `M 184 ${140 - arch} L 198 ${126 - arch * 1.1} L 214 ${118 - arch * 1.2}`
              }
              fill="none"
              stroke={skinColor}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            {renderHead(204, 132 - arch, true)}
          </g>
        );
      }

      // 進階 8 & 高階 8. 椅緣撐體 / 直腿椅緣撐體
      case "adv_08":
      case "expert_08": {
        const isStraight = id === "expert_08";
        const dip = pingPong * 20;
        return (
          <g>
            <ellipse cx="155" cy="170" rx="68" ry="6" fill="#E5DEC9" />
            {renderChair(104, 126, true)}
            {isStraight ? (
              <path d={`M 140 ${126 + dip} L 208 164`} fill="none" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            ) : (
              <path d={`M 142 ${126 + dip} L 176 ${126 + dip} L 190 165`} fill="none" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            )}
            <line x1="142" y1={124 + dip} x2="142" y2={82 + dip} stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <path d={`M 140 ${86 + dip} L 122 ${108 + dip * 0.5} L 122 126`} fill="none" stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(142, 66 + dip, true)}
          </g>
        );
      }

      // 進階 9 & 高階 9. 標準棒式 / 動態棒式輪流抬腳
      case "adv_09":
      case "expert_09": {
        const isDynamic = id === "expert_09";
        const breath = isDynamic ? 1 : pingPong * 2.5;
        const liftA = isDynamic ? activeLeft * 22 : 0;
        const liftB = isDynamic ? activeRight * 22 : 0;
        return (
          <g>
            <rect x="52" y="156" width="196" height="10" rx="5" fill={matColor} stroke="#5F806B" strokeWidth="1.4" />
            <ellipse cx="150" cy={118 - breath} rx="34" ry={14 + breath * 2} fill={arrowColor} fillOpacity="0.14" />
            {/* 雙腳（動態棒式輪流抬離墊面） */}
            <line x1="78" y1={152 - liftA} x2="144" y2={122 - breath} stroke={isDynamic && !isSecondHalf ? arrowColor : pantsColor} strokeWidth="11.5" strokeLinecap="round" />
            {isDynamic && (
              <line x1="82" y1={152 - liftB} x2="144" y2={124 - breath} stroke={isSecondHalf ? arrowColor : pantsAlt} strokeWidth="10.5" strokeLinecap="round" />
            )}
            <line x1="140" y1={122 - breath} x2="196" y2={116 - breath} stroke={shirtColor} strokeWidth="17" strokeLinecap="round" />
            <path d={`M 194 ${120 - breath} L 194 152 L 214 152`} fill="none" stroke={skinColor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {renderHead(210, 108 - breath, true)}
          </g>
        );
      }

      // 進階 10 & 高階 10. 慢速登山者 / 交叉慢速登山者（明確左右輪流提膝）
      case "adv_10":
      case "expert_10": {
        const leftPull = activeLeft;
        const rightPull = activeRight;
        const crossOffset = id === "expert_10" ? 8 : 0;
        const leftKneeX = 82 + leftPull * 74;
        const leftKneeY = 152 - leftPull * (18 + crossOffset);
        const rightKneeX = 82 + rightPull * 74;
        const rightKneeY = 152 - rightPull * (18 - crossOffset * 0.4);
        return (
          <g>
            <rect x="52" y="156" width="196" height="10" rx="5" fill={matColor} stroke="#5F806B" strokeWidth="1.4" />
            <path d={`M 136 108 L ${leftKneeX} ${leftKneeY} L ${leftKneeX - 10} 152`} fill="none" stroke={!isSecondHalf ? arrowColor : pantsAlt} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M 136 108 L ${rightKneeX} ${rightKneeY} L ${rightKneeX - 10} 152`} fill="none" stroke={isSecondHalf ? arrowColor : pantsColor} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="134" y1="108" x2="196" y2="96" stroke={shirtColor} strokeWidth="18" strokeLinecap="round" />
            <line x1="194" y1="98" x2="198" y2="154" stroke={skinColor} strokeWidth="7" strokeLinecap="round" />
            {renderHead(212, 86, true)}
          </g>
        );
      }

      // 其他狀態（例如組間休息）
      default: {
        const sway = altWave * 10;
        return (
          <g>
            <ellipse cx="150" cy="170" rx="52" ry="6" fill="#E5DEC9" />
            <line x1="142" y1="112" x2="140" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <line x1="158" y1="112" x2="160" y2="165" stroke={pantsColor} strokeWidth="11" strokeLinecap="round" />
            <rect x="137" y="64" width="26" height="50" rx="10" fill={shirtColor} />
            <line x1="137" y1="72" x2="122" y2={98 + sway} stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            <line x1="163" y1="72" x2="178" y2={98 - sway} stroke={skinColor} strokeWidth="6.5" strokeLinecap="round" />
            {renderHead(150, 46, true)}
          </g>
        );
      }
    }
  };

  const sideBadge = getSideBadgeText();

  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl bg-[#FAF7F0] border border-[#EFE9DA] overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 300 185"
        className={`w-full h-full ${compact ? "max-h-24" : "max-h-36"}`}
        role="img"
        aria-label="動態動作示範"
      >
        <g transform={mirrorX ? "translate(300, 0) scale(-1, 1)" : undefined}>
          {renderScene()}
        </g>
      </svg>
      {!compact && (
        <>
          <span className="absolute bottom-1.5 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#555E58] border border-[#E2DAC8]">
            {paused ? t("anim_paused") : t("anim_playing")}
          </span>
          {sideBadge && (
            <span
              className="absolute top-1.5 right-2 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm"
              style={{ backgroundColor: arrowColor }}
            >
              {sideBadge}
            </span>
          )}
        </>
      )}
    </div>
  );
};

import React, { useEffect, useId, useState } from "react";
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
  speedMultiplier?: number;
  heightClass?: string;
  className?: string;
}

/**
 * 30 項動作（基礎 10 ＋ 進階 10 ＋ 高階 10）與 6 項暖身／緩和伸展的 60fps 精細繪本級關節示範元件
 * 具備多段四肢關節、肌群發力暈光、姿勢對齊虛線、動態方向箭頭與扶椅／靠牆細節；
 * 支援 0.5x 慢動作調速、左右交替雙半週期與單邊換邊鏡像翻轉。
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
  speedMultiplier = 1,
  heightClass,
  className = "",
}) => {
  const { lang, t } = useI18n();
  const uid = useId().replace(/:/g, "");
  const [phase, setPhase] = useState(0);

  const id = routineId || exerciseId || "rest";

  // 雙半週期左右交替示範動作
  const isAlternatingOrDual = [
    "basic_09",
    "basic_10",
    "adv_03",
    "adv_04",
    "expert_04",
    "adv_10",
    "expert_10",
    "expert_09",
    "warmup_march",
    "warmup_ankle_leg",
    "cooldown_calf",
    "cooldown_glute",
  ].includes(id);

  // 單邊獨立完成再換邊的動作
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

  const baseCycleSec = Math.max(2.4, tempoSec);
  const rawCycleSec =
    isAlternatingOrDual || (isUnilateral && !sideLabel)
      ? Math.max(4.6, baseCycleSec * 1.45)
      : baseCycleSec;
  const effectiveCycleSec = rawCycleSec / Math.max(0.25, speedMultiplier);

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
  // 雙半週期左右交替波形
  const isSecondHalf = phase >= 0.5;
  const halfPhase = isSecondHalf ? (phase - 0.5) * 2 : phase * 2;
  const halfPulse = 0.5 - 0.5 * Math.cos(halfPhase * Math.PI * 2);
  const activeLeft = !isSecondHalf ? halfPulse : 0;
  const activeRight = isSecondHalf ? halfPulse : 0;
  const altWave = Math.sin(phase * Math.PI * 2);

  // 單邊動作鏡像翻轉
  const isRightSide = Boolean(
    sideLabel &&
      (sideLabel.includes("右") || sideLabel.toLowerCase().includes("right"))
  );
  const isLeftSide = Boolean(
    sideLabel &&
      (sideLabel.includes("左") || sideLabel.toLowerCase().includes("left"))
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
  const shirtShade =
    resolvedTier === "expert"
      ? "#46405D"
      : resolvedTier === "advanced"
      ? "#A34E33"
      : "#396554";
  const arrowColor =
    resolvedTier === "expert"
      ? "#5A5475"
      : resolvedTier === "advanced"
      ? "#B85A3A"
      : "#3D6B59";

  const pantsColor = "#34414D";
  const pantsAlt = "#617282";
  const skinColor = "#F3C7A2";
  const skinAlt = "#DAA982";
  const skinStroke = "#B8845E";
  const hairColor = "#5B4334";
  const hairSilver = "#9A8F85";
  const chairWood = "#A9825A";
  const chairDark = "#7C5B3B";
  const chairSeat = "#E8DCC8";
  const matColor = "#8DB39A";
  const matDark = "#5F806B";
  const wallColor = "#DED5C5";
  const shoeMain = "#F8F7F4";
  const shoeSole = "#3F4952";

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

  // ==================== 繪本級共構場景原語 ====================

  const renderRoomBackdrop = () => (
    <g>
      <rect x="0" y="0" width="300" height="170" fill={`url(#bgGrad_${uid})`} />
      {/* 溫暖室內踢腳線與木地板暗示 */}
      <rect x="0" y="164" width="300" height="6" fill="#EDE5D3" />
      <line x1="0" y1="170" x2="300" y2="170" stroke="#DDD2BD" strokeWidth="1.5" />
      <rect x="0" y="170" width="300" height="15" fill="#F2EBD9" />
    </g>
  );

  const renderFloorShadow = (cx = 150, rx = 56, cy = 171) => (
    <ellipse cx={cx} cy={cy} rx={rx} ry="5.5" fill="#D9CEB6" opacity="0.85" />
  );

  const renderYogaMat = (x = 46, width = 208) => (
    <g>
      <ellipse cx={x + width / 2} cy="168" rx={width * 0.49} ry="4" fill="#D6CCB5" />
      <rect
        x={x}
        y="156"
        width={width}
        height="10"
        rx="5"
        fill={matColor}
        stroke={matDark}
        strokeWidth="1.4"
      />
      <line
        x1={x + 10}
        y1="159"
        x2={x + width - 10}
        y2="159"
        stroke="#B5D3BF"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* 捲邊細節 */}
      <circle cx={x + 5} cy="161" r="4.5" fill="#779E85" stroke={matDark} strokeWidth="1.1" />
    </g>
  );

  const renderWall = (x: number, y = 22, h = 148) => (
    <g>
      <rect
        x={x}
        y={y}
        width="14"
        height={h}
        rx="3"
        fill={wallColor}
        stroke="#BEB3A0"
        strokeWidth="1.5"
      />
      <line x1={x + 4} y1={y + 8} x2={x + 4} y2={y + h - 8} stroke="#EEE7D9" strokeWidth="1.5" />
      <line x1={x} y1={y + 42} x2={x + 14} y2={y + 42} stroke="#C8BDAA" strokeWidth="1" />
      <line x1={x} y1={y + 92} x2={x + 14} y2={y + 92} stroke="#C8BDAA" strokeWidth="1" />
    </g>
  );

  const renderHead = (cx: number, cy: number, facingRight = true, tiltDeg = 0) => {
    const dir = facingRight ? 1 : -1;
    return (
      <g transform={tiltDeg !== 0 ? `rotate(${tiltDeg} ${cx} ${cy})` : undefined}>
        {/* 頸部 */}
        <rect x={cx - 3.5} y={cy + 7} width="7" height="8" rx="3" fill={skinAlt} />
        {/* 後腦勺頭髮與銀絲高光 */}
        <path
          d={
            facingRight
              ? `M ${cx - 8} ${cy - 3} Q ${cx - 17} ${cy - 1} ${cx - 16} ${cy + 9}`
              : `M ${cx + 8} ${cy - 3} Q ${cx + 17} ${cy - 1} ${cx + 16} ${cy + 9}`
          }
          fill="none"
          stroke={hairColor}
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* 耳朵 */}
        <circle cx={cx - dir * 9.5} cy={cy + 1.5} r="2.6" fill={skinAlt} stroke={skinStroke} strokeWidth="0.9" />
        {/* 臉龐 */}
        <circle cx={cx} cy={cy} r="10.8" fill={skinColor} stroke="#3B3530" strokeWidth="1.5" />
        {/* 頭頂柔和髮型 */}
        <path
          d={`M ${cx - 10.6} ${cy - 2} A 10.8 10.8 0 0 1 ${cx + 10.6} ${cy - 2} Q ${cx} ${cy - 8.5} ${cx - 10.6} ${cy - 2}`}
          fill={hairColor}
        />
        <path
          d={`M ${cx - 6} ${cy - 7} Q ${cx} ${cy - 10.5} ${cx + 6} ${cy - 7}`}
          fill="none"
          stroke={hairSilver}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* 眉、眼、腮紅、親切微笑 */}
        <circle cx={cx + dir * 4.2} cy={cy - 0.5} r="1.3" fill="#2F2925" />
        <path
          d={`M ${cx + dir * 2.2} ${cy - 3.3} Q ${cx + dir * 4.2} ${cy - 4.3} ${cx + dir * 6.2} ${cy - 3.1}`}
          fill="none"
          stroke={hairColor}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <ellipse cx={cx + dir * 4.8} cy={cy + 2.5} rx="2.4" ry="1.3" fill="#EB9C84" opacity="0.55" />
        <path
          d={`M ${cx + dir * 1.5} ${cy + 4.4} Q ${cx + dir * 4.4} ${cy + 6.4} ${cx + dir * 6.8} ${cy + 4.2}`}
          fill="none"
          stroke="#75493A"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    );
  };

  /** 側面／斜向軀幹，附衣領、衣擺與腰帶強調脊柱中立 */
  const renderTorsoLine = (x1: number, y1: number, x2: number, y2: number, width = 18) => {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    return (
      <g>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={shirtShade} strokeWidth={width + 2} strokeLinecap="round" />
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={shirtColor} strokeWidth={width - 1.5} strokeLinecap="round" />
        {/* 衣服腰腹高光褶皺線 */}
        <line x1={x1} y1={y1} x2={mx} y2={my} stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="3.5" strokeLinecap="round" />
        {/* 臀腰交界褲頭帶 */}
        <circle cx={x1} cy={y1} r={width * 0.44} fill={pantsColor} />
      </g>
    );
  };

  /** 正向站姿軀幹，含領口、袖口與腰帶 */
  const renderTorsoFront = (cx: number, topY: number, height = 50, width = 28) => {
    const x = cx - width / 2;
    return (
      <g>
        <rect
          x={x}
          y={topY}
          width={width}
          height={height}
          rx="10"
          fill={shirtColor}
          stroke={shirtShade}
          strokeWidth="1.5"
        />
        {/* V 領 */}
        <path
          d={`M ${cx - 5.5} ${topY} L ${cx} ${topY + 7.5} L ${cx + 5.5} ${topY}`}
          fill="none"
          stroke="#FAF7F0"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* 褲頭帶 */}
        <rect x={x + 1} y={topY + height - 7} width={width - 2} height="6" rx="2.5" fill={pantsColor} />
      </g>
    );
  };

  /** 雙段腿部（大腿 + 小腿 + 關節圓帽 + 運動鞋） */
  const renderTwoSegLeg = (
    hipX: number,
    hipY: number,
    kneeX: number,
    kneeY: number,
    ankleX: number,
    ankleY: number,
    color: string,
    facingRight = true,
    showShoe = true
  ) => {
    const dir = facingRight ? 1 : -1;
    return (
      <g>
        <line x1={hipX} y1={hipY} x2={kneeX} y2={kneeY} stroke={color} strokeWidth="12.5" strokeLinecap="round" />
        <line x1={kneeX} y1={kneeY} x2={ankleX} y2={ankleY} stroke={color} strokeWidth="10" strokeLinecap="round" />
        <circle cx={kneeX} cy={kneeY} r="5.5" fill={color} />
        <circle cx={kneeX} cy={kneeY} r="2.2" fill="#FFFFFF" opacity="0.24" />
        {showShoe && (
          <g>
            <path
              d={`M ${ankleX - 4 * dir} ${ankleY} L ${ankleX + 12 * dir} ${ankleY + 2} Q ${ankleX + 15 * dir} ${ankleY + 6} ${ankleX + 11 * dir} ${ankleY + 7} L ${ankleX - 5 * dir} ${ankleY + 7} Z`}
              fill={shoeMain}
              stroke="#343E46"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <line
              x1={ankleX - 5 * dir}
              y1={ankleY + 7}
              x2={ankleX + 12 * dir}
              y2={ankleY + 7}
              stroke={shoeSole}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        )}
      </g>
    );
  };

  /** 單段伸直腿 + 運動鞋 */
  const renderStraightLeg = (
    hipX: number,
    hipY: number,
    ankleX: number,
    ankleY: number,
    color: string,
    facingRight = true,
    showShoe = true
  ) => renderTwoSegLeg(hipX, hipY, (hipX + ankleX) / 2, (hipY + ankleY) / 2, ankleX, ankleY, color, facingRight, showShoe);

  /** 雙段手臂（上臂短袖口 + 前臂 + 手肘圓關節 + 手掌） */
  const renderTwoSegArm = (
    shX: number,
    shY: number,
    elX: number,
    elY: number,
    handX: number,
    handY: number,
    skin = skinColor,
    withSleeve = true
  ) => {
    const sleeveX = shX + (elX - shX) * 0.36;
    const sleeveY = shY + (elY - shY) * 0.36;
    return (
      <g>
        <line x1={shX} y1={shY} x2={elX} y2={elY} stroke={skin} strokeWidth="7.2" strokeLinecap="round" />
        <line x1={elX} y1={elY} x2={handX} y2={handY} stroke={skin} strokeWidth="6.2" strokeLinecap="round" />
        {withSleeve && (
          <line x1={shX} y1={shY} x2={sleeveX} y2={sleeveY} stroke={shirtColor} strokeWidth="10.2" strokeLinecap="round" />
        )}
        <circle cx={elX} cy={elY} r="3.4" fill={skin} />
        <circle cx={handX} cy={handY} r="4.2" fill={skin} stroke={skinStroke} strokeWidth="1.2" />
      </g>
    );
  };

  /** 實木穩固椅子（含立體坐墊、橫桿與靠背） */
  const renderChair = (x: number, y: number, facingRight = true) => (
    <g>
      {/* 椅子地面投影 */}
      <ellipse cx={x} cy={y + 39} rx="24" ry="4" fill="#D5C8B0" />
      {facingRight ? (
        <g>
          <rect x={x - 22} y={y - 36} width="7" height="39" rx="3" fill={chairWood} stroke={chairDark} strokeWidth="1.3" />
          <line x1={x - 18.5} y1={y - 26} x2={x - 18.5} y2={y - 8} stroke="#C79F74" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <rect x={x + 15} y={y - 36} width="7" height="39" rx="3" fill={chairWood} stroke={chairDark} strokeWidth="1.3" />
          <line x1={x + 18.5} y1={y - 26} x2={x + 18.5} y2={y - 8} stroke="#C79F74" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {/* 椅腳與橫桿 */}
      <line x1={x - 16} y1={y + 8} x2={x - 18} y2={y + 38} stroke={chairWood} strokeWidth="4.8" strokeLinecap="round" />
      <line x1={x + 16} y1={y + 8} x2={x + 18} y2={y + 38} stroke={chairWood} strokeWidth="4.8" strokeLinecap="round" />
      <line x1={x - 17} y1={y + 24} x2={x + 17} y2={y + 24} stroke={chairDark} strokeWidth="2.8" strokeLinecap="round" />
      {/* 坐墊 */}
      <rect x={x - 22} y={y} width="44" height="9" rx="3.5" fill={chairSeat} stroke={chairDark} strokeWidth="1.4" />
      <line x1={x - 18} y1={y + 2.5} x2={x + 18} y2={y + 2.5} stroke="#F6EFE2" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );

  /** 目標發力肌群脈動光暈（幫助初學者辨識正確發力部位） */
  const renderMuscleGlow = (cx: number, cy: number, rx: number, ry: number, intensity = 0.6) => (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      fill={arrowColor}
      opacity={0.14 + intensity * 0.24}
    />
  );

  /** 姿勢對齊虛線參考 */
  const renderAlignmentGuide = (x1: number, y1: number, x2: number, y2: number) => (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={arrowColor}
      strokeWidth="1.6"
      strokeDasharray="4 4"
      opacity="0.65"
    />
  );

  /** 施力方向動態箭頭 */
  const renderMotionArrow = (x1: number, y1: number, x2: number, y2: number) => {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = 7;
    const ax1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
    const ay1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
    const ax2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
    const ay2 = y2 - headLen * Math.sin(angle + Math.PI / 6);
    return (
      <g opacity="0.9">
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={arrowColor} strokeWidth="2.4" strokeLinecap="round" />
        <polygon points={`${x2},${y2} ${ax1},${ay1} ${ax2},${ay2}`} fill={arrowColor} />
      </g>
    );
  };

  const renderScene = () => {
    switch (id) {
      // ================ 暖身 3 步驟 ================
      case "warmup_march": {
        const lLift = activeLeft * 26;
        const rLift = activeRight * 26;
        return (
          <g>
            {renderFloorShadow(150, 56)}
            {renderMuscleGlow(150, 128, 22, 16, Math.max(activeLeft, activeRight))}
            {renderTwoSegLeg(142, 110, 132 - lLift * 0.25, 138 - lLift, 138 - lLift * 0.2, 165 - lLift * 0.72, !isSecondHalf ? arrowColor : pantsColor, false)}
            {renderTwoSegLeg(158, 110, 168 + rLift * 0.25, 138 - rLift, 162 + rLift * 0.2, 165 - rLift * 0.72, isSecondHalf ? arrowColor : pantsAlt, true)}
            {renderTorsoFront(150, 62, 50, 28)}
            {renderTwoSegArm(136, 69, 123, 84 - rLift * 0.35, 116, 98 - rLift * 0.75)}
            {renderTwoSegArm(164, 69, 177, 84 - lLift * 0.35, 184, 98 - lLift * 0.75)}
            {renderHead(150, 44, true)}
            {!isSecondHalf ? renderMotionArrow(112, 145, 112, 121) : renderMotionArrow(188, 145, 188, 121)}
          </g>
        );
      }

      case "warmup_shoulder": {
        const ang = phase * Math.PI * 2;
        const dx = Math.cos(ang) * 13;
        const dy = Math.sin(ang) * 13;
        return (
          <g>
            {renderFloorShadow(150, 50)}
            {renderMuscleGlow(150, 68, 28, 12, 0.7)}
            {renderStraightLeg(142, 114, 140, 165, pantsColor, false)}
            {renderStraightLeg(158, 114, 160, 165, pantsAlt, true)}
            {renderTorsoFront(150, 64, 50, 28)}
            <circle cx="115" cy="74" r="14.5" fill="none" stroke={arrowColor} strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="185" cy="74" r="14.5" fill="none" stroke={arrowColor} strokeWidth="2" strokeDasharray="4 3" />
            {renderTwoSegArm(136, 70, 115 + dx, 74 + dy, 134, 66)}
            {renderTwoSegArm(164, 70, 185 - dx, 74 + dy, 166, 66)}
            {renderHead(150, 46, true)}
          </g>
        );
      }

      case "warmup_ankle_leg": {
        const kickL = activeLeft * 26;
        const kickR = activeRight * 26;
        return (
          <g>
            {renderFloorShadow(150, 60)}
            {renderChair(192, 130, true)}
            {renderMuscleGlow(156, 152, 16, 12, Math.max(activeLeft, activeRight))}
            {renderStraightLeg(138, 106, 138 + kickL * 0.9, 165 - kickL * 0.45, !isSecondHalf ? arrowColor : pantsColor, true)}
            {renderStraightLeg(146, 106, 146 + kickR * 0.9, 165 - kickR * 0.45, isSecondHalf ? arrowColor : pantsAlt, true)}
            {renderTorsoLine(142, 106, 145, 62, 19)}
            {renderTwoSegArm(147, 67, 162, 82, 173, 94)}
            {renderHead(145, 44, true)}
            <circle cx="162" cy="154" r="10" fill="none" stroke={arrowColor} strokeWidth="2" strokeDasharray="3 3" />
            {renderMotionArrow(155, 163, 174, 152)}
          </g>
        );
      }

      // ================ 緩和伸展 3 步驟 ================
      case "cooldown_calf": {
        const stretch = isSecondHalf ? activeRight : activeLeft;
        const lean = stretch * 10;
        return (
          <g>
            {renderWall(206, 24, 148)}
            {renderFloorShadow(145, 60)}
            {renderMuscleGlow(124 - lean * 0.2, 138, 12, 22, stretch)}
            {renderAlignmentGuide(104 - lean * 0.4, 165, 168 + lean * 0.6, 54)}
            {renderTwoSegLeg(148, 106, 168 + lean, 134, 168, 165, isSecondHalf ? pantsAlt : pantsColor, true)}
            {renderStraightLeg(144, 106, 104 - lean * 0.4, 165, arrowColor, true)}
            {renderTorsoLine(146, 106, 164 + lean * 0.6, 68, 18)}
            {renderTwoSegArm(162 + lean * 0.6, 70, 184 + lean * 0.3, 74, 205, 78)}
            {renderHead(168 + lean * 0.6, 50, true)}
            {renderMotionArrow(176, 58, 196, 64)}
          </g>
        );
      }

      case "cooldown_glute": {
        const lift = Math.max(activeLeft * 22, activeRight * 22);
        return (
          <g>
            {renderFloorShadow(152, 58)}
            {renderChair(136, 130, true)}
            {renderMuscleGlow(146, 126, 18, 14, lift / 22)}
            {renderTwoSegLeg(142, 126, 172, 130, 174, 165, pantsAlt, true)}
            {renderTwoSegLeg(142, 126, 168 - lift * 0.4, 126 - lift * 1.1, 166 - lift * 0.5, 158 - lift * 0.9, arrowColor, true)}
            {renderTorsoLine(138, 124, 136, 74, 19)}
            {renderTwoSegArm(140, 78, 154, 102 - lift * 0.5, 166 - lift * 0.4, 122 - lift * 1.0)}
            {renderHead(136, 56, true)}
            {renderMotionArrow(178, 142, 162, 114)}
          </g>
        );
      }

      case "cooldown_chest": {
        const open = pingPong * 14;
        return (
          <g>
            {renderFloorShadow(150, 50)}
            {renderMuscleGlow(150, 82, 20 + open * 0.7, 16 + open * 0.5, pingPong)}
            {renderStraightLeg(142, 114, 140, 165, pantsColor, false)}
            {renderStraightLeg(158, 114, 160, 165, pantsAlt, true)}
            {renderTorsoFront(150, 64, 50, 28)}
            {renderTwoSegArm(138, 72, 128 - open * 0.5, 96 + open * 0.3, 148, 106 + open * 0.2)}
            {renderTwoSegArm(162, 72, 172 + open * 0.5, 96 + open * 0.3, 152, 106 + open * 0.2)}
            {renderHead(150, 46, true)}
            {renderMotionArrow(116, 86, 98, 82)}
            {renderMotionArrow(184, 86, 202, 82)}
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
            {renderFloorShadow(155, 60)}
            {isChair && renderChair(122, 130, true)}
            {renderMuscleGlow(hipX + 6, hipY + 8, 22, 16, squat)}
            {renderAlignmentGuide(172, 85, 172, 166)}
            {renderTwoSegLeg(hipX, hipY, kneeX, kneeY, 160, 165, pantsColor, true)}
            {renderTorsoLine(hipX, hipY, shoulderX, shoulderY, 19)}
            {renderTwoSegArm(shoulderX, shoulderY + 2, shoulderX + 20 + squat * 4, shoulderY + 3, shoulderX + 38 + squat * 7, shoulderY + 4 - squat * 4)}
            {renderHead(shoulderX + 2, shoulderY - 16, true)}
            {squat > 0.5 ? renderMotionArrow(106, 114, 106, 84) : renderMotionArrow(106, 84, 106, 114)}
          </g>
        );
      }

      // 高階 1. 保加利亞分腿蹲（單邊，支援左右鏡像）
      case "expert_01": {
        const dip = pingPong * 22;
        return (
          <g>
            {renderFloorShadow(150, 66)}
            {renderChair(104, 130, true)}
            {renderMuscleGlow(162, 120 + dip * 0.6, 22, 16, pingPong)}
            {renderAlignmentGuide(176, 84, 176, 165)}
            {/* 後腳背搭在椅面 */}
            {renderTwoSegLeg(146, 106 + dip, 126, 132 + dip * 0.5, 106, 126, pantsAlt, true, true)}
            {/* 前腳支撐下蹲 */}
            {renderTwoSegLeg(152, 106 + dip, 174 + dip * 0.3, 134 + dip * 0.3, 176, 165, pantsColor, true, true)}
            {renderTorsoLine(150, 104 + dip, 152, 62 + dip, 18.5)}
            {renderTwoSegArm(152, 68 + dip, 140, 86 + dip, 148, 98 + dip)}
            {renderHead(152, 44 + dip, true)}
            {renderMotionArrow(196, 98, 196, 126)}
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
            {renderFloorShadow(150, 58)}
            {renderChair(192, 130, true)}
            {renderMuscleGlow(138, 142 - lift, 11, 18, pingPong)}
            {renderTwoSegLeg(138, 106 - lift, 139, 134 - lift, 138, 162 - lift, pantsColor, true, false)}
            {/* 墊腳腳掌 */}
            <path d={`M 134 ${162 - lift} L 146 168 L 152 168`} fill="none" stroke={shoeMain} strokeWidth="6" strokeLinecap="round" />
            <line x1="138" y1="169" x2="152" y2="169" stroke={shoeSole} strokeWidth="2.4" strokeLinecap="round" />
            {isSingle && renderTwoSegLeg(136, 106 - lift, 122, 132 - lift, 112, 144 - lift, pantsAlt, true, true)}
            {renderTorsoLine(138, 104 - lift, 140, 62 - lift, 18.5)}
            {renderTwoSegArm(142, 66 - lift, 160, 83 - lift * 0.45, 173, 94)}
            {renderHead(140, 44 - lift, true)}
            {renderMotionArrow(116, 160, 116, 134)}
          </g>
        );
      }

      // 3. 扶椅側抬腿（單邊）
      case "basic_03": {
        const swing = pingPong * 34;
        return (
          <g>
            {renderFloorShadow(150, 60)}
            {renderChair(104, 130, false)}
            {renderMuscleGlow(160, 108, 16, 14, pingPong)}
            {renderAlignmentGuide(156, 36, 156, 166)}
            {renderStraightLeg(152, 104, 152, 165, pantsColor, true)}
            {renderStraightLeg(160, 104, 164 + swing, 162 - swing * 0.65, arrowColor, true)}
            {renderTorsoFront(156, 62, 46, 26)}
            {renderTwoSegArm(144, 67, 132, 82, 122, 94)}
            {renderTwoSegArm(168, 67, 172, 83, 175, 97)}
            {renderHead(156, 44, true)}
            {renderMotionArrow(180, 152, 206, 134)}
          </g>
        );
      }

      // 4. 扶椅後抬腿（單邊）
      case "basic_04": {
        const kick = pingPong * 32;
        return (
          <g>
            {renderFloorShadow(150, 60)}
            {renderChair(192, 130, true)}
            {renderMuscleGlow(138, 106, 16, 13, pingPong)}
            {renderAlignmentGuide(148, 36, 148, 166)}
            {renderStraightLeg(146, 104, 146, 165, pantsColor, true)}
            {renderStraightLeg(142, 104, 134 - kick, 162 - kick * 0.7, arrowColor, true)}
            {renderTorsoLine(146, 104, 148, 62, 18.5)}
            {renderTwoSegArm(150, 66, 163, 82, 173, 94)}
            {renderHead(148, 44, true)}
            {renderMotionArrow(126, 154, 98, 136)}
          </g>
        );
      }

      // 5. 微蹲靜止
      case "basic_05": {
        const pulse = pingPong * 2.5;
        return (
          <g>
            {renderWall(90, 24, 148)}
            {renderFloorShadow(145, 50)}
            {renderMuscleGlow(132, 122 + pulse, 24, 14, 0.55 + pingPong * 0.35)}
            {renderAlignmentGuide(150, 102, 150, 166)}
            {renderTwoSegLeg(116, 118 + pulse, 148, 124 + pulse, 148, 165, pantsColor, true)}
            {renderTorsoLine(114, 118 + pulse, 114, 74 + pulse, 18.5)}
            {renderTwoSegArm(116, 78 + pulse, 126, 98 + pulse, 138, 112)}
            {renderHead(115, 56 + pulse, true)}
          </g>
        );
      }

      // 6. 靠牆伏地挺身
      case "basic_06": {
        const lean = pingPong * 16;
        const shX = 166 + lean;
        const shY = 74 + lean * 0.25;
        const hipX = 138 + lean * 0.55;
        const hipY = 118 + lean * 0.14;
        return (
          <g>
            {renderWall(206, 22, 150)}
            {renderFloorShadow(136, 54)}
            {renderAlignmentGuide(108, 164, shX + 4, shY - 12)}
            {renderMuscleGlow(shX - 2, shY + 6, 16, 14, pingPong)}
            {renderStraightLeg(hipX, hipY, 108, 164, pantsColor, true)}
            {renderTorsoLine(hipX, hipY, shX, shY, 18.5)}
            {renderTwoSegArm(shX, shY + 2, shX + 16 - lean * 0.4, shY + 12, 205, 82)}
            {renderHead(shX + 6, shY - 16, true)}
            {lean > 8 ? renderMotionArrow(168, 52, 148, 52) : renderMotionArrow(148, 52, 168, 52)}
          </g>
        );
      }

      // 7. W 字背肌收縮
      case "basic_07": {
        const squeeze = pingPong;
        const elbowDx = squeeze * 12;
        return (
          <g>
            {renderFloorShadow(150, 50)}
            {renderMuscleGlow(150, 82, 18, 16, squeeze)}
            {renderStraightLeg(142, 114, 140, 165, pantsColor, false)}
            {renderStraightLeg(158, 114, 160, 165, pantsAlt, true)}
            {renderTorsoFront(150, 64, 52, 28)}
            {renderTwoSegArm(136, 72, 112 + elbowDx * 0.4, 88 + squeeze * 6, 104 + elbowDx * 0.3, 54 + squeeze * 4)}
            {renderTwoSegArm(164, 72, 188 - elbowDx * 0.4, 88 + squeeze * 6, 196 - elbowDx * 0.3, 54 + squeeze * 4)}
            {renderHead(150, 46, true)}
            {renderMotionArrow(118, 86, 134, 86)}
            {renderMotionArrow(182, 86, 166, 86)}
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
            {renderFloorShadow(150, 50)}
            {renderMuscleGlow(150, 68, 26, 12, push)}
            {renderStraightLeg(142, 114, 140, 165, pantsColor, false)}
            {renderStraightLeg(158, 114, 160, 165, pantsAlt, true)}
            {renderTorsoFront(150, 64, 52, 28)}
            {renderTwoSegArm(136, 72, 150 - elbowXOffset, elbowY, 130, handY)}
            {renderTwoSegArm(164, 72, 150 + elbowXOffset, elbowY, 170, handY)}
            {renderHead(150, 48, true)}
            {renderMotionArrow(106, 68, 106, 36 - push * 10)}
            {renderMotionArrow(194, 68, 194, 36 - push * 10)}
          </g>
        );
      }

      // 9. 鳥狗式（扶椅版，雙半週期左右交替）
      case "basic_09": {
        const extA = activeLeft;
        const extB = activeRight;
        return (
          <g>
            {renderFloorShadow(150, 76)}
            {renderChair(200, 130, false)}
            {renderMuscleGlow(150, 96, 26, 12, Math.max(extA, extB))}
            {renderAlignmentGuide(80, 96, 224, 92)}
            {/* 雙腿交替往後伸平 */}
            {renderStraightLeg(128, 100, 126 - extA * 54, 165 - extA * 68, !isSecondHalf ? arrowColor : pantsColor, true)}
            {renderStraightLeg(126, 100, 132 - extB * 54, 165 - extB * 68, isSecondHalf ? arrowColor : pantsAlt, true)}
            {renderTorsoLine(126, 98, 176, 94, 18.5)}
            {/* 雙手交替扶椅／往前伸平 */}
            {renderTwoSegArm(176, 94, 182 + extA * 18, 112 - extA * 20, 188 + extA * 36, 128 - extA * 36, !isSecondHalf ? arrowColor : skinColor, false)}
            {renderTwoSegArm(176, 96, 180 + extB * 18, 114 - extB * 20, 184 + extB * 36, 128 - extB * 36, isSecondHalf ? arrowColor : skinAlt, false)}
            {renderHead(186, 78, true)}
            {Math.max(extA, extB) > 0.2 && (
              <>
                {renderMotionArrow(104, 82, 74, 82)}
                {renderMotionArrow(198, 82, 228, 82)}
              </>
            )}
          </g>
        );
      }

      // 10. 死蟲式（仰躺版，雙半週期對側交替）
      case "basic_10": {
        const reachA = activeLeft;
        const reachB = activeRight;
        return (
          <g>
            {renderYogaMat(48, 204)}
            {renderMuscleGlow(144, 146, 28, 11, Math.max(reachA, reachB))}
            {renderTorsoLine(114, 146, 176, 146, 18.5)}
            {renderHead(192, 142, false)}
            {/* 雙腿交替往下伸直點地 */}
            {renderTwoSegLeg(114, 146, 102 - reachA * 30, 118 + reachA * 28, 78 - reachA * 22, 120 + reachA * 28, !isSecondHalf ? arrowColor : pantsColor, false)}
            {renderTwoSegLeg(114, 148, 106 - reachB * 30, 118 + reachB * 28, 84 - reachB * 22, 120 + reachB * 28, isSecondHalf ? arrowColor : pantsAlt, false)}
            {/* 雙手交替往頭頂延伸 */}
            {renderTwoSegArm(172, 142, 172 + reachA * 21, 124 + reachA * 18, 172 + reachA * 42, 106 + reachA * 36, !isSecondHalf ? arrowColor : skinColor, false)}
            {renderTwoSegArm(175, 144, 176 + reachB * 21, 126 + reachB * 18, 176 + reachB * 42, 108 + reachB * 36, isSecondHalf ? arrowColor : skinAlt, false)}
            {renderMotionArrow(80, 106, 56, 134)}
            {renderMotionArrow(184, 96, 214, 128)}
          </g>
        );
      }

      // 進階 3. 後跨弓箭步（雙半週期左腳後跨 ↔ 右腳後跨）
      case "adv_03": {
        const dipL = activeLeft;
        const dipR = activeRight;
        const dip = Math.max(dipL, dipR);
        const yDrop = dip * 22;
        return (
          <g>
            {renderFloorShadow(150, 68)}
            {renderMuscleGlow(148, 122 + yDrop * 0.5, 28, 16, dip)}
            {!isSecondHalf ? (
              <>
                {renderTwoSegLeg(148, 106 + yDrop, 166 + dipL * 8, 134 + yDrop * 0.4, 166, 165, pantsAlt, true)}
                {renderTwoSegLeg(146, 106 + yDrop, 122 - dipL * 16, 136 + yDrop * 0.8, 108 - dipL * 16, 165, arrowColor, true)}
              </>
            ) : (
              <>
                {renderTwoSegLeg(148, 106 + yDrop, 132 - dipR * 8, 134 + yDrop * 0.4, 132, 165, pantsAlt, false)}
                {renderTwoSegLeg(150, 106 + yDrop, 174 + dipR * 16, 136 + yDrop * 0.8, 188 + dipR * 16, 165, arrowColor, false)}
              </>
            )}
            {renderTorsoLine(148, 106 + yDrop, 148, 62 + yDrop, 18.5)}
            {renderTwoSegArm(148, 70 + yDrop, 136, 88 + yDrop, 146, 100 + yDrop)}
            {renderHead(148, 44 + yDrop, !isSecondHalf)}
            {renderMotionArrow(196, 80, 196, 108)}
          </g>
        );
      }

      // 高階 3. 後跨弓箭步提膝（單邊動作：後跨下蹲 → 站起高抬膝）
      case "expert_03": {
        const lunge = !isSecondHalf ? halfPulse : 0;
        const kneeDrive = isSecondHalf ? halfPulse : 0;
        const yDrop = lunge * 20;
        return (
          <g>
            {renderFloorShadow(150, 68)}
            {renderMuscleGlow(152, 114 + yDrop * 0.5, 24, 16, Math.max(lunge, kneeDrive))}
            {renderTwoSegLeg(148, 106 + yDrop, 162 + lunge * 6, 134 + yDrop * 0.4, 160, 165, pantsColor, true)}
            {renderTwoSegLeg(
              146,
              106 + yDrop,
              128 - lunge * 18 + kneeDrive * 52,
              138 + lunge * 12 - kneeDrive * 46,
              118 - lunge * 18 + kneeDrive * 62,
              165 - kneeDrive * 34,
              arrowColor,
              true
            )}
            {renderTorsoLine(148, 106 + yDrop, 148, 62 + yDrop, 18.5)}
            {renderTwoSegArm(150, 68 + yDrop, 158, 78 + yDrop - kneeDrive * 8, 166, 88 + yDrop - kneeDrive * 16)}
            {renderHead(148, 44 + yDrop, true)}
            {isSecondHalf
              ? renderMotionArrow(196, 132, 196, 94)
              : renderMotionArrow(110, 128, 96, 146)}
          </g>
        );
      }

      // 進階 4 & 高階 4. 側弓箭步 / 滑步側弓箭步交替
      case "adv_04":
      case "expert_04": {
        const shift = isSecondHalf ? activeRight * 30 : -activeLeft * 30;
        const bend = Math.max(activeLeft, activeRight) * (id === "expert_04" ? 18 : 14);
        return (
          <g>
            {renderFloorShadow(150, 78)}
            {renderMuscleGlow(150 + shift, 114 + bend, 24, 16, Math.max(activeLeft, activeRight))}
            {renderStraightLeg(144 + shift, 102 + bend, 110, 165, !isSecondHalf ? arrowColor : pantsAlt, false)}
            {renderStraightLeg(156 + shift, 102 + bend, 190, 165, isSecondHalf ? arrowColor : pantsColor, true)}
            {renderTorsoFront(150 + shift, 60 + bend, 46, 28)}
            {renderTwoSegArm(138 + shift, 68 + bend, 144 + shift, 84 + bend, 150 + shift, 88 + bend)}
            {renderTwoSegArm(162 + shift, 68 + bend, 156 + shift, 84 + bend, 150 + shift, 88 + bend)}
            {renderHead(150 + shift, 44 + bend, true)}
            {!isSecondHalf ? renderMotionArrow(126, 48, 96, 48) : renderMotionArrow(174, 48, 204, 48)}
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
            {renderYogaMat(44, 212)}
            {isElevated && renderChair(196, 126, false)}
            {renderMuscleGlow(144, 146 - lift, 18, 12, pingPong)}
            {renderAlignmentGuide(94, 148, 196, 92 - lift * 0.8)}
            {renderTwoSegLeg(
              142,
              146 - lift,
              isElevated ? 170 : 174,
              (isElevated ? 126 : 132) - lift * 0.4,
              isElevated ? 184 : 182,
              isElevated ? 126 : 156,
              pantsColor,
              true
            )}
            {renderStraightLeg(144, 146 - lift, 202, 92 - lift * 0.8, arrowColor, true)}
            {renderTorsoLine(146, 146 - lift, 94, 148, 18.5)}
            {renderHead(76, 144, true)}
            {renderMotionArrow(144, 118, 144, 92)}
          </g>
        );
      }

      // 進階 6 & 高階 6. 跪姿伏地挺身 / 標準伏地挺身
      case "adv_06":
      case "expert_06": {
        const isStandard = id === "expert_06";
        const down = pingPong * 20;
        const hipX = isStandard ? 124 : 110;
        const hipY = isStandard ? 132 + down * 0.4 : 138;
        return (
          <g>
            {renderYogaMat(48, 204)}
            {renderMuscleGlow(182, 112 + down * 0.8, 18, 14, pingPong)}
            {isStandard && renderAlignmentGuide(76, 152, 196, 102 + down)}
            {isStandard
              ? renderStraightLeg(hipX, hipY, 76, 152, pantsColor, false)
              : renderTwoSegLeg(hipX - 2, hipY - 8, 110, 152, 88, 152, pantsColor, false)}
            {renderTorsoLine(hipX - 2, hipY, 188, 106 + down, 18.5)}
            {renderTwoSegArm(186, 108 + down, 178, 132 + down * 0.5, 192, 154)}
            {renderHead(202, 96 + down, true)}
            {down > 10 ? renderMotionArrow(158, 104, 158, 76) : renderMotionArrow(158, 76, 158, 104)}
          </g>
        );
      }

      // 進階 7 & 高階 7. 俯臥超人式 / 超人式 Y-T-W 複合背肌
      case "adv_07":
      case "expert_07": {
        const arch = pingPong * 18;
        return (
          <g>
            {renderYogaMat(48, 204)}
            {renderMuscleGlow(160, 144 - arch * 0.6, 28, 12, pingPong)}
            {renderStraightLeg(142, 148, 82, 148 - arch, pantsColor, false)}
            {renderTorsoLine(138, 148, 190, 144 - arch, 18)}
            {renderTwoSegArm(
              184,
              140 - arch,
              id === "expert_07" ? 204 - pingPong * 16 : 198,
              (id === "expert_07" ? 124 : 126) - arch * 1.1,
              id === "expert_07" ? 222 - pingPong * 18 : 214,
              (id === "expert_07" ? 112 : 118) - arch * 1.2
            )}
            {renderHead(204, 132 - arch, true)}
            {renderMotionArrow(88, 126, 88, 100)}
            {renderMotionArrow(214, 104, 214, 78)}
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
            {renderFloorShadow(155, 68)}
            {renderChair(104, 126, true)}
            {renderMuscleGlow(130, 102 + dip * 0.6, 14, 16, pingPong)}
            {isStraight
              ? renderStraightLeg(140, 126 + dip, 208, 164, pantsColor, true)
              : renderTwoSegLeg(142, 126 + dip, 176, 126 + dip, 190, 165, pantsColor, true)}
            {renderTorsoLine(142, 124 + dip, 142, 82 + dip, 18.5)}
            {renderTwoSegArm(140, 86 + dip, 122, 108 + dip * 0.5, 122, 126)}
            {renderHead(142, 66 + dip, true)}
            {renderMotionArrow(166, 74, 166, 104)}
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
            {renderYogaMat(48, 204)}
            {renderMuscleGlow(156, 120 - breath, 34, 14, 0.5 + pingPong * 0.4)}
            {renderAlignmentGuide(78, 152, 200, 114 - breath)}
            {renderStraightLeg(144, 122 - breath, 78, 152 - liftA, isDynamic && !isSecondHalf ? arrowColor : pantsColor, false)}
            {isDynamic && renderStraightLeg(144, 124 - breath, 82, 152 - liftB, isSecondHalf ? arrowColor : pantsAlt, false)}
            {renderTorsoLine(140, 122 - breath, 196, 116 - breath, 18)}
            {renderTwoSegArm(194, 120 - breath, 194, 152, 214, 152)}
            {renderHead(210, 108 - breath, true)}
            {isDynamic && renderMotionArrow(70, 144, 70, 116)}
          </g>
        );
      }

      // 進階 10 & 高階 10. 慢速登山者 / 交叉慢速登山者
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
            {renderYogaMat(48, 204)}
            {renderMuscleGlow(158, 106, 26, 14, Math.max(leftPull, rightPull))}
            {renderAlignmentGuide(78, 142, 202, 92)}
            {renderTwoSegLeg(136, 108, leftKneeX, leftKneeY, leftKneeX - 10, 152, !isSecondHalf ? arrowColor : pantsAlt, true)}
            {renderTwoSegLeg(136, 108, rightKneeX, rightKneeY, rightKneeX - 10, 152, isSecondHalf ? arrowColor : pantsColor, true)}
            {renderTorsoLine(134, 108, 196, 96, 18.5)}
            {renderTwoSegArm(194, 98, 196, 126, 198, 154)}
            {renderHead(212, 86, true)}
            {renderMotionArrow(102, 134, 146, 124)}
          </g>
        );
      }

      // 其他狀態（組間休息／吸氣放鬆）
      default: {
        const sway = altWave * 10;
        return (
          <g>
            {renderFloorShadow(150, 52)}
            {renderMuscleGlow(150, 86, 22, 18, pingPong)}
            {renderStraightLeg(142, 114, 140, 165, pantsColor, false)}
            {renderStraightLeg(158, 114, 160, 165, pantsAlt, true)}
            {renderTorsoFront(150, 64, 50, 28)}
            {renderTwoSegArm(136, 72, 128, 86 + sway * 0.4, 120, 98 + sway)}
            {renderTwoSegArm(164, 72, 172, 86 - sway * 0.4, 180, 98 - sway)}
            {renderHead(150, 46, true)}
          </g>
        );
      }
    }
  };

  const sideBadge = getSideBadgeText();
  const resolvedHeight =
    heightClass ?? (compact ? "max-h-24" : "max-h-44");

  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl bg-[#F6F1E5] border border-[#E5DEC9] overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 300 185"
        className={`w-full h-full ${resolvedHeight}`}
        role="img"
        aria-label={t("player_see_anim")}
      >
        <defs>
          <linearGradient id={`bgGrad_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FAF7F0" />
            <stop offset="100%" stopColor="#F2EBDC" />
          </linearGradient>
        </defs>
        {renderRoomBackdrop()}
        <g transform={mirrorX ? "translate(300, 0) scale(-1, 1)" : undefined}>
          {renderScene()}
        </g>
      </svg>
      {!compact && stepType !== "none" && (
        <>
          <span className="absolute bottom-1.5 left-2 rounded-full bg-white/92 px-2.5 py-0.5 text-[10px] font-bold text-[#555E58] border border-[#E2DAC8] shadow-xs">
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

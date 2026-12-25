import type { RpeFeeling, WorkoutLog } from "../core/types";
import type { AppLanguage } from "../i18n/types";
import { getAndroidBridge, shareImageCardViaAndroid } from "./nativeBridge";

function rpeLabel(rpe: RpeFeeling, lang: AppLanguage): string {
  const map: Record<AppLanguage, Record<RpeFeeling, string>> = {
    "zh-TW": {
      easy: "輕鬆游刃有餘",
      just_right: "剛剛好有運動感",
      hard: "很有挑戰・全力完成",
    },
    en: {
      easy: "Felt Easy & Smooth",
      just_right: "Just Right",
      hard: "Challenging・All Out",
    },
    ja: {
      easy: "余裕で達成",
      just_right: "ちょうど良い負荷",
      hard: "しっかり追い込み",
    },
    "zh-CN": {
      easy: "轻松游刃有余",
      just_right: "刚刚好有运动感",
      hard: "很有挑战・全力完成",
    },
  };
  return map[lang][rpe];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export interface ShareCardOptions {
  nickname?: string;
  totalSessions?: number;
}

/**
 * 繪製 1080x1350 溫暖手冊風格「今日運動打卡圖卡」PNG Blob（支援 4 國語言與個人化完成證明）
 */
export async function renderShareCardBlob(
  log: WorkoutLog,
  lang: AppLanguage = "zh-TW",
  options?: ShareCardOptions
): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Cannot create canvas context");
  }

  const isExpert = log.tier === "expert";
  const isAdv = log.tier === "advanced";
  const accent = isExpert ? "#5A5475" : isAdv ? "#B85A3A" : "#3D6B59";
  const accentSoft = isExpert ? "#ECEAF4" : isAdv ? "#F7E5DE" : "#E3EEE8";
  const fontStack =
    '"Microsoft JhengHei", "PingFang TC", "Hiragino Sans", "Noto Sans TC", sans-serif';

  const displayNick = (options?.nickname ?? log.user_nickname ?? "").trim();
  const safeNick =
    displayNick.length > 16 ? `${displayNick.slice(0, 16)}…` : displayNick;
  const totalSessions =
    typeof options?.totalSessions === "number" && options.totalSessions > 0
      ? options.totalSessions
      : null;

  const copy = {
    "zh-TW": {
      header: safeNick
        ? `🏅 ${safeNick} 的今日完成證明`
        : "50+ 居家徒手肌力・今日運動打卡",
      tier: isExpert ? "高階挑戰版" : isAdv ? "進階加強版" : "基礎版",
      totalMin: (m: number) => `總計 ${m} 分鐘${log.quick_mode ? " (快速版)" : ""}`,
      sessionBadge: (n: number) => `累計第 ${n} 次`,
      doneTitle: "今日完成項目",
      skipped: "略過休息",
      sets: (n: number, d: boolean) => `完成 ${n} 組${d ? " (保護版)" : ""}`,
      recoveryFallback: "已完成今日恢復與溫和活動",
      rpePrefix: "今日體感：",
      songPrefix: "♫ 今日運動金曲：",
      songNone: "未填寫（專注呼吸節奏）",
      notePrefix: "備註：",
      footer: "保持自然呼吸、量力而為，每天強壯一點點！",
    },
    en: {
      header: safeNick
        ? `🏅 ${safeNick}'s Workout Certificate`
        : "50+ Home Strength・Daily Check-in",
      tier: isExpert ? "Expert Tier" : isAdv ? "Advanced Tier" : "Basic Tier",
      totalMin: (m: number) => `Total ${m} min${log.quick_mode ? " (Express)" : ""}`,
      sessionBadge: (n: number) => `Session #${n}`,
      doneTitle: "Completed Today",
      skipped: "Skipped",
      sets: (n: number, d: boolean) => `${n} sets${d ? " (Gentle)" : ""}`,
      recoveryFallback: "Completed today's recovery & gentle activity",
      rpePrefix: "Feeling: ",
      songPrefix: "♫ Workout Song: ",
      songNone: "Focused on steady breathing",
      notePrefix: "Note: ",
      footer: "Breathe steadily, move safely, grow stronger every day!",
    },
    ja: {
      header: safeNick
        ? `🏅 ${safeNick} さんの本日の達成証明`
        : "50+ おうち自重筋トレ・今日の記録",
      tier: isExpert ? "上級版" : isAdv ? "中級版" : "基礎版",
      totalMin: (m: number) => `合計 ${m} 分${log.quick_mode ? " (時短版)" : ""}`,
      sessionBadge: (n: number) => `累計 ${n} 回目`,
      doneTitle: "本日の完了メニュー",
      skipped: "スキップ",
      sets: (n: number, d: boolean) => `${n} セット完了${d ? " (やさしい版)" : ""}`,
      recoveryFallback: "本日のリカバリー・軽運動を完了",
      rpePrefix: "今日の体感：",
      songPrefix: "♫ 今日の一曲：",
      songNone: "呼吸に集中してトレーニング",
      notePrefix: "メモ：",
      footer: "息を止めずにマイペースで、毎日少しずつ強く！",
    },
    "zh-CN": {
      header: safeNick
        ? `🏅 ${safeNick} 的今日完成证明`
        : "50+ 居家徒手肌力・今日运动打卡",
      tier: isExpert ? "高阶挑战版" : isAdv ? "进阶加强版" : "基础版",
      totalMin: (m: number) => `总计 ${m} 分钟${log.quick_mode ? " (快速版)" : ""}`,
      sessionBadge: (n: number) => `累计第 ${n} 次`,
      doneTitle: "今日完成项目",
      skipped: "跳过休息",
      sets: (n: number, d: boolean) => `完成 ${n} 组${d ? " (保护版)" : ""}`,
      recoveryFallback: "已完成今日恢复与温和活动",
      rpePrefix: "今日体感：",
      songPrefix: "♫ 今日运动金曲：",
      songNone: "未填写（专注呼吸节奏）",
      notePrefix: "备注：",
      footer: "保持自然呼吸、量力而为，每天强壮一点点！",
    },
  }[lang];

  // 背景暖米白
  ctx.fillStyle = "#FAF7F0";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#DED5C3";
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 42, 42, width - 84, height - 84, 36);
  ctx.stroke();

  ctx.fillStyle = accent;
  drawRoundedRect(ctx, 76, 82, width - 152, 168, 28);
  ctx.fill();

  ctx.fillStyle = "#FAF7F0";
  ctx.font = `bold ${safeNick.length > 10 ? 30 : 34}px ${fontStack}`;
  ctx.fillText(copy.header, 120, 148);

  ctx.font = `bold 48px ${fontStack}`;
  ctx.fillText(log.theme_zh || "50+ Strength", 120, 214);

  const mins = Math.max(1, Math.round(log.duration_sec / 60));
  if (totalSessions) {
    ctx.fillStyle = accentSoft;
    drawRoundedRect(ctx, 76, 282, 360, 74, 20);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = `bold 26px ${fontStack}`;
    ctx.fillText(`${log.date_iso}｜${copy.tier}`, 96, 329);

    ctx.fillStyle = "#EFE9DA";
    drawRoundedRect(ctx, 452, 282, 300, 74, 20);
    ctx.fill();
    ctx.fillStyle = "#242926";
    ctx.font = `bold 26px ${fontStack}`;
    ctx.fillText(copy.totalMin(mins), 474, 329);

    ctx.fillStyle = accentSoft;
    drawRoundedRect(ctx, 768, 282, width - 844, 74, 20);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = `bold 26px ${fontStack}`;
    ctx.fillText(copy.sessionBadge(totalSessions), 792, 329);
  } else {
    ctx.fillStyle = accentSoft;
    drawRoundedRect(ctx, 76, 282, 420, 74, 20);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = `bold 30px ${fontStack}`;
    ctx.fillText(`${log.date_iso}  |  ${copy.tier}`, 102, 330);

    ctx.fillStyle = "#EFE9DA";
    drawRoundedRect(ctx, 520, 282, width - 596, 74, 20);
    ctx.fill();
    ctx.fillStyle = "#242926";
    ctx.font = `bold 30px ${fontStack}`;
    ctx.fillText(copy.totalMin(mins), 548, 330);
  }

  ctx.fillStyle = "#FFFFFF";
  drawRoundedRect(ctx, 76, 390, width - 152, 480, 28);
  ctx.fill();
  ctx.strokeStyle = "#E6DEC8";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = `bold 34px ${fontStack}`;
  ctx.fillText(copy.doneTitle, 116, 454);

  let yCursor = 516;
  if (log.completed_exercises.length > 0) {
    const items = log.completed_exercises.slice(0, 6);
    for (const ex of items) {
      ctx.fillStyle = ex.was_skipped ? "#9CA3AF" : "#242926";
      ctx.font = `bold 30px ${fontStack}`;
      const statusText = ex.was_skipped
        ? copy.skipped
        : copy.sets(ex.completed_sets, ex.was_downgraded);
      ctx.fillText(`✓  ${ex.name_zh}`, 116, yCursor);
      ctx.fillStyle = accent;
      ctx.font = `26px ${fontStack}`;
      ctx.fillText(statusText, 640, yCursor);
      yCursor += 58;
    }
  } else if (log.rest_checklist.length > 0) {
    for (const item of log.rest_checklist.slice(0, 5)) {
      ctx.fillStyle = "#242926";
      ctx.font = `bold 30px ${fontStack}`;
      ctx.fillText(`✓  ${item}`, 116, yCursor);
      yCursor += 60;
    }
  } else {
    ctx.fillStyle = "#242926";
    ctx.font = `bold 32px ${fontStack}`;
    ctx.fillText(`✓  ${copy.recoveryFallback}`, 116, yCursor);
  }

  ctx.fillStyle = accentSoft;
  drawRoundedRect(ctx, 76, 904, width - 152, 236, 28);
  ctx.fill();

  ctx.fillStyle = "#242926";
  ctx.font = `bold 30px ${fontStack}`;
  ctx.fillText(`${copy.rpePrefix}${rpeLabel(log.rpe, lang)}`, 116, 968);

  const song = log.song_title.trim() || copy.songNone;
  ctx.fillStyle = accent;
  ctx.font = `bold 34px ${fontStack}`;
  ctx.fillText(`${copy.songPrefix}${song}`, 116, 1038);

  if (log.notes.trim()) {
    ctx.fillStyle = "#4B5563";
    ctx.font = `26px ${fontStack}`;
    const notePreview =
      log.notes.trim().length > 26
        ? `${log.notes.trim().slice(0, 26)}…`
        : log.notes.trim();
    ctx.fillText(`${copy.notePrefix}${notePreview}`, 116, 1102);
  }

  ctx.fillStyle = "#5B645E";
  ctx.font = `bold 28px ${fontStack}`;
  ctx.fillText(copy.footer, 130, 1236);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Card export failed"));
      },
      "image/png",
      0.95
    );
  });
}

/** 將 PNG Blob 轉成純 Base64 字串（供 Android 原生橋接傳遞） */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      if (commaIdx >= 0) {
        resolve(result.slice(commaIdx + 1));
      } else {
        reject(new Error("Base64 轉換失敗"));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("讀取圖卡資料失敗"));
    reader.readAsDataURL(blob);
  });
}

export async function shareOrDownloadCard(
  log: WorkoutLog,
  lang: AppLanguage = "zh-TW",
  options?: ShareCardOptions
): Promise<"shared" | "downloaded"> {
  const blob = await renderShareCardBlob(log, lang, options);
  const filename = `50plus-strength-${log.date_iso}.png`;
  const shareTitle = `50+ Strength | ${log.date_iso}`;
  const shareText = `${log.theme_zh}${
    log.song_title ? ` - ${log.song_title}` : ""
  }`;

  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.shareImageCard === "function") {
    const base64Png = await blobToBase64(blob);
    const nativeRes = await shareImageCardViaAndroid(
      filename,
      base64Png,
      shareTitle,
      shareText
    );
    if (nativeRes) {
      if (nativeRes.status === "shared") return "shared";
      if (nativeRes.status === "saved") return "downloaded";
      throw new Error(nativeRes.message || "Android 圖卡分享失敗");
    }
  }

  const file = new File([blob], filename, { type: "image/png" });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        files: [file],
      });
      return "shared";
    } catch {
      // 取消分享時改為下載
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return "downloaded";
}

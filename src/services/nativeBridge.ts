/**
 * Android 原生橋接介面宣告（對應 MainActivity.kt 注入的 window.AndroidNative）
 */
export interface AndroidBackupExportResult {
  status: "saved" | "shared" | "cancelled" | "error";
  filename?: string;
  message?: string;
}

export interface AndroidCardShareResult {
  status: "shared" | "saved" | "error";
  savedToGallery?: boolean;
  message?: string;
}

export interface AndroidNativeBridgeInterface {
  isAvailable(): boolean;
  speak(text: string, rate: number, interrupt: boolean): void;
  speakWithLang?(
    text: string,
    rate: number,
    interrupt: boolean,
    langTag: string
  ): void;
  stopSpeak(): void;
  getTtsStatus?(langTag: string): string;
  installTtsData?(): boolean;
  openTtsSettings?(): boolean;
  playTone(freqHz: number, durationMs: number, volume: number): void;
  setKeepScreenOn(enable: boolean): void;
  pickLocalMusic(): void;
  playLocalMusic(uriStr: string, volume: number): void;
  pauseLocalMusic(): void;
  stopLocalMusic(): void;
  setMusicVolume(volume: number): void;
  openSystemMusicApp(): void;
  exportBackupJson?(filename: string, jsonContent: string): void;
  shareImageCard?(
    filename: string,
    base64Png: string,
    title: string,
    text: string
  ): void;
}

declare global {
  interface Window {
    AndroidNative?: AndroidNativeBridgeInterface;
    __onAndroidMusicPicked?: (payload: {
      cancelled?: boolean;
      title?: string;
      uri?: string;
    }) => void;
    __onAndroidMusicError?: (payload: { message?: string }) => void;
    __onAndroidBackupExported?: (payload: AndroidBackupExportResult) => void;
    __onAndroidCardShared?: (payload: AndroidCardShareResult) => void;
  }
}

export function getAndroidBridge(): AndroidNativeBridgeInterface | null {
  if (typeof window === "undefined") return null;
  const bridge = window.AndroidNative;
  if (!bridge) return null;
  try {
    return bridge.isAvailable() ? bridge : null;
  } catch {
    return null;
  }
}

/** 透過 Android 原生 SAF 檔案選擇器匯出備份檔；非 Android APP 環境回傳 null */
export function exportBackupViaAndroid(
  filename: string,
  jsonContent: string
): Promise<AndroidBackupExportResult | null> {
  const bridge = getAndroidBridge();
  if (!bridge || typeof bridge.exportBackupJson !== "function") {
    return Promise.resolve(null);
  }

  return new Promise<AndroidBackupExportResult>((resolve) => {
    // 若先前尚有未完成回呼，先結束以防 Promise 懸掛
    if (window.__onAndroidBackupExported) {
      window.__onAndroidBackupExported({ status: "cancelled" });
    }

    let settled = false;
    const finish = (res: AndroidBackupExportResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (window.__onAndroidBackupExported === handleResult) {
        delete window.__onAndroidBackupExported;
      }
      resolve(res);
    };

    const handleResult = (payload: AndroidBackupExportResult) => {
      finish(payload);
    };

    const timer = window.setTimeout(() => {
      finish({ status: "error", message: "Export timed out" });
    }, 5 * 60 * 1000);

    window.__onAndroidBackupExported = handleResult;

    try {
      bridge.exportBackupJson!(filename, jsonContent);
    } catch (err) {
      finish({ status: "error", message: String(err) });
    }
  });
}

/** 透過 Android 原生 FileProvider 分享打卡圖卡；非 Android APP 環境回傳 null */
export function shareImageCardViaAndroid(
  filename: string,
  base64Png: string,
  title: string,
  text: string
): Promise<AndroidCardShareResult | null> {
  const bridge = getAndroidBridge();
  if (!bridge || typeof bridge.shareImageCard !== "function") {
    return Promise.resolve(null);
  }

  return new Promise<AndroidCardShareResult>((resolve) => {
    if (window.__onAndroidCardShared) {
      window.__onAndroidCardShared({
        status: "error",
        message: "Superseded by new share request",
      });
    }

    let settled = false;
    const finish = (res: AndroidCardShareResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (window.__onAndroidCardShared === handleResult) {
        delete window.__onAndroidCardShared;
      }
      resolve(res);
    };

    const handleResult = (payload: AndroidCardShareResult) => {
      finish(payload);
    };

    const timer = window.setTimeout(() => {
      finish({ status: "error", message: "Share timed out" });
    }, 30 * 1000);

    window.__onAndroidCardShared = handleResult;

    try {
      bridge.shareImageCard!(filename, base64Png, title, text);
    } catch (err) {
      finish({ status: "error", message: String(err) });
    }
  });
}

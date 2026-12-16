import { getAndroidBridge } from "./nativeBridge";

/**
 * 螢幕常亮服務（同時支援 Android 原生視窗旗標與瀏覽器 Screen Wake Lock API）
 */
class WakeLockService {
  private sentinel: WakeLockSentinel | null = null;
  private wantActive = false;
  private listenerAttached = false;

  async acquire(): Promise<void> {
    this.wantActive = true;
    const android = getAndroidBridge();
    if (android) {
      try {
        android.setKeepScreenOn(true);
      } catch {
        // 忽略錯誤
      }
    }
    this.attachVisibilityListener();
    await this.requestLock();
  }

  async release(): Promise<void> {
    this.wantActive = false;
    const android = getAndroidBridge();
    if (android) {
      try {
        android.setKeepScreenOn(false);
      } catch {
        // 忽略錯誤
      }
    }
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch {
        // 忽略釋放例外
      }
      this.sentinel = null;
    }
  }

  private async requestLock(): Promise<void> {
    if (
      typeof navigator === "undefined" ||
      !("wakeLock" in navigator) ||
      document.visibilityState !== "visible"
    ) {
      return;
    }
    try {
      this.sentinel = await navigator.wakeLock.request("screen");
    } catch {
      // 電池省電模式或未支援時靜默降級
    }
  }

  private attachVisibilityListener() {
    if (this.listenerAttached || typeof document === "undefined") return;
    this.listenerAttached = true;
    document.addEventListener("visibilitychange", () => {
      if (this.wantActive && document.visibilityState === "visible") {
        void this.requestLock();
      }
    });
  }
}

export const wakeLock = new WakeLockService();

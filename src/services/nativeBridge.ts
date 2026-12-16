/**
 * Android 原生橋接介面宣告（對應 MainActivity.kt 注入的 window.AndroidNative）
 */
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
  playTone(freqHz: number, durationMs: number, volume: number): void;
  setKeepScreenOn(enable: boolean): void;
  pickLocalMusic(): void;
  playLocalMusic(uriStr: string, volume: number): void;
  pauseLocalMusic(): void;
  stopLocalMusic(): void;
  setMusicVolume(volume: number): void;
  openSystemMusicApp(): void;
}

declare global {
  interface Window {
    AndroidNative?: AndroidNativeBridgeInterface;
    __onAndroidMusicPicked?: (payload: { title: string; uri: string }) => void;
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

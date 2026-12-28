import type { LinkedMusicTrack } from "../core/types";
import { storage } from "../storage";
import { getAndroidBridge } from "./nativeBridge";

export interface MusicPlayerState {
  currentTrack: LinkedMusicTrack | null;
  isPlaying: boolean;
  volume: number;
}

type Listener = (state: MusicPlayerState) => void;

/**
 * 運動音樂連結與播放服務：
 * - Android 原生：透過 SAF 挑選本機音檔並以原生 MediaPlayer 低音量循環播放（不蓋過教練語音）
 * - Web / PWA：透過檔案選取器儲存音檔 Blob 至 IndexedDB 並以 <audio> 播放
 */
class MusicPlayerService {
  private audioEl: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private state: MusicPlayerState = {
    currentTrack: null,
    isPlaying: false,
    volume: 0.32,
  };
  private listeners = new Set<Listener>();

  constructor() {
    if (typeof window !== "undefined") {
      window.__onAndroidMusicError = () => {
        if (this.state.isPlaying) {
          this.state = { ...this.state, isPlaying: false };
          this.emit();
        }
      };
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snapshot = { ...this.state };
    for (const fn of this.listeners) {
      fn(snapshot);
    }
  }

  getState(): MusicPlayerState {
    return { ...this.state };
  }

  isAndroidNative(): boolean {
    return Boolean(getAndroidBridge());
  }

  /**
   * 從手機或電腦挑選本機音樂檔並回傳 LinkedMusicTrack
   */
  async pickLocalTrack(): Promise<LinkedMusicTrack | null> {
    const android = getAndroidBridge();
    if (android) {
      return new Promise<LinkedMusicTrack | null>((resolve) => {
        let settled = false;
        const timer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            window.__onAndroidMusicPicked = undefined;
            resolve(null);
          }
        }, 120000);

        window.__onAndroidMusicPicked = (payload) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          window.__onAndroidMusicPicked = undefined;
          if (payload?.cancelled || !payload?.uri) {
            resolve(null);
            return;
          }
          resolve({
            id: `track_${Date.now()}`,
            title: payload.title || "手機音樂",
            source_type: "android_uri",
            uri_or_key: payload.uri,
          });
        };

        android.pickLocalMusic();
      });
    }

    // Web / PWA 檔案選取器並存入 IndexedDB
    return new Promise<LinkedMusicTrack | null>((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "audio/*,.mp3,.m4a,.wav,.ogg,.aac";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const key = `music_blob_${Date.now()}`;
        await storage.saveMusicBlob(key, file);
        const cleanTitle = file.name.replace(/\.[^.]+$/, "") || "本機音樂";
        resolve({
          id: `track_${Date.now()}`,
          title: cleanTitle,
          source_type: "web_blob",
          uri_or_key: key,
        });
      };
      input.click();
    });
  }

  async playTrack(track: LinkedMusicTrack): Promise<boolean> {
    const android = getAndroidBridge();
    if (android && track.source_type === "android_uri") {
      try {
        this.cleanupWebAudio();
        android.playLocalMusic(track.uri_or_key, this.state.volume);
        this.state = { ...this.state, currentTrack: track, isPlaying: true };
        this.emit();
        return true;
      } catch {
        return false;
      }
    }

    if (track.source_type === "builtin") {
      try {
        if (android) {
          try {
            android.stopLocalMusic();
          } catch {
            // 忽略
          }
        }
        this.cleanupWebAudio();
        const audio = new Audio(track.uri_or_key);
        audio.loop = true;
        audio.volume = this.state.volume;
        await audio.play();
        this.audioEl = audio;
        this.state = { ...this.state, currentTrack: track, isPlaying: true };
        this.emit();
        return true;
      } catch {
        return false;
      }
    }

    if (track.source_type === "web_blob") {
      try {
        if (android) {
          try {
            android.stopLocalMusic();
          } catch {
            // 忽略
          }
        }
        const blob = await storage.getMusicBlob(track.uri_or_key);
        if (!blob) return false;
        this.cleanupWebAudio();
        const url = URL.createObjectURL(blob);
        this.currentObjectUrl = url;
        const audio = new Audio(url);
        audio.loop = true;
        audio.volume = this.state.volume;
        await audio.play();
        this.audioEl = audio;
        this.state = { ...this.state, currentTrack: track, isPlaying: true };
        this.emit();
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  pause(): void {
    const android = getAndroidBridge();
    if (android) {
      try {
        android.pauseLocalMusic();
      } catch {
        // 忽略
      }
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.state = { ...this.state, isPlaying: false };
    this.emit();
  }

  async toggleTrack(track: LinkedMusicTrack): Promise<boolean> {
    if (
      this.state.isPlaying &&
      this.state.currentTrack?.id === track.id
    ) {
      this.pause();
      return false;
    }
    return this.playTrack(track);
  }

  stop(): void {
    const android = getAndroidBridge();
    if (android) {
      try {
        android.stopLocalMusic();
      } catch {
        // 忽略
      }
    }
    this.cleanupWebAudio();
    this.state = { ...this.state, isPlaying: false };
    this.emit();
  }

  setVolume(vol: number): void {
    const safeVol = Math.min(1, Math.max(0.05, vol));
    const android = getAndroidBridge();
    if (android) {
      try {
        android.setMusicVolume(safeVol);
      } catch {
        // 忽略
      }
    }
    if (this.audioEl) {
      this.audioEl.volume = safeVol;
    }
    this.state = { ...this.state, volume: safeVol };
    this.emit();
  }

  openPhoneMusicApp(searchKeyword?: string): void {
    const android = getAndroidBridge();
    if (android) {
      android.openSystemMusicApp();
      return;
    }
    const q = encodeURIComponent(searchKeyword || "50+ workout music");
    window.open(
      `https://music.youtube.com/search?q=${q}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  private cleanupWebAudio() {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = "";
      this.audioEl = null;
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }
}

export const musicPlayer = new MusicPlayerService();

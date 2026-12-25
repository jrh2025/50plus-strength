import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import {
  DEFAULT_PREFERENCES,
  type BackupEnvelope,
  type JointFeedback,
  type UserPreferences,
  type WorkoutLog,
} from "../core/types";
import { BUILTIN_MUSIC_TRACKS, LEGACY_DEFAULT_SONGS } from "../core/builtinMusic";
import type { StorageAdapter } from "./adapter";

interface Strength50PlusDB extends DBSchema {
  preferences: {
    key: string;
    value: UserPreferences;
  };
  workout_logs: {
    key: string;
    value: WorkoutLog;
    indexes: { "by-date": string };
  };
  joint_feedback: {
    key: string;
    value: JointFeedback;
    indexes: { "by-date": string };
  };
  music_blobs: {
    key: string;
    value: Blob;
  };
}

const DB_NAME = "strength50plus_db";
const DB_VERSION = 2;
const PREF_KEY = "user_preferences";

export class IndexedDbStorageAdapter implements StorageAdapter {
  private dbPromise: Promise<IDBPDatabase<Strength50PlusDB>> | null = null;

  private getDb(): Promise<IDBPDatabase<Strength50PlusDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<Strength50PlusDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains("preferences")) {
            db.createObjectStore("preferences");
          }
          if (!db.objectStoreNames.contains("workout_logs")) {
            const logStore = db.createObjectStore("workout_logs", {
              keyPath: "id",
            });
            logStore.createIndex("by-date", "date_iso");
          }
          if (!db.objectStoreNames.contains("joint_feedback")) {
            const jfStore = db.createObjectStore("joint_feedback", {
              keyPath: "id",
            });
            jfStore.createIndex("by-date", "date_iso");
          }
          if (!db.objectStoreNames.contains("music_blobs")) {
            db.createObjectStore("music_blobs");
          }
        },
      });
    }
    return this.dbPromise;
  }

  async init(): Promise<void> {
    await this.getDb();
  }

  async requestPersistence(): Promise<boolean> {
    try {
      if (navigator.storage && typeof navigator.storage.persist === "function") {
        const already = await navigator.storage.persisted();
        if (already) return true;
        return await navigator.storage.persist();
      }
    } catch {
      // 忽略部分瀏覽器不支援的例外
    }
    return false;
  }

  async getPreferences(): Promise<UserPreferences> {
    const db = await this.getDb();
    const saved = await db.get("preferences", PREF_KEY);
    if (!saved) {
      return { ...DEFAULT_PREFERENCES };
    }
    const cleanedFavorites = (saved.favorite_songs ?? []).filter(
      (s) => !LEGACY_DEFAULT_SONGS.has(s)
    );
    return {
      ...DEFAULT_PREFERENCES,
      ...saved,
      favorite_songs: cleanedFavorites,
      active_music_id:
        saved.active_music_id ?? BUILTIN_MUSIC_TRACKS[0]?.id ?? null,
      user_nickname: saved.user_nickname ?? "",
    };
  }

  async savePreferences(prefs: UserPreferences): Promise<void> {
    const db = await this.getDb();
    await db.put("preferences", prefs, PREF_KEY);
  }

  async getWorkoutLogs(): Promise<WorkoutLog[]> {
    const db = await this.getDb();
    const all = await db.getAll("workout_logs");
    return all.sort((a, b) => b.completed_at.localeCompare(a.completed_at));
  }

  async saveWorkoutLog(log: WorkoutLog): Promise<void> {
    const db = await this.getDb();
    await db.put("workout_logs", log);
  }

  async deleteWorkoutLog(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("workout_logs", id);
  }

  async getJointFeedback(): Promise<JointFeedback[]> {
    const db = await this.getDb();
    const all = await db.getAll("joint_feedback");
    return all.sort((a, b) => b.date_iso.localeCompare(a.date_iso));
  }

  async saveJointFeedback(entry: JointFeedback): Promise<void> {
    const db = await this.getDb();
    await db.put("joint_feedback", entry);
  }

  async exportSnapshot(): Promise<BackupEnvelope> {
    const [preferences, workout_logs, joint_feedback] = await Promise.all([
      this.getPreferences(),
      this.getWorkoutLogs(),
      this.getJointFeedback(),
    ]);
    return {
      schema_version: 1,
      app_name: "50plus-bodyweight-strength",
      exported_at: new Date().toISOString(),
      preferences,
      workout_logs,
      joint_feedback,
    };
  }

  async importSnapshot(envelope: BackupEnvelope): Promise<void> {
    const db = await this.getDb();
    const tx = db.transaction(
      ["preferences", "workout_logs", "joint_feedback"],
      "readwrite"
    );
    await tx.objectStore("preferences").put(envelope.preferences, PREF_KEY);

    const logStore = tx.objectStore("workout_logs");
    await logStore.clear();
    for (const log of envelope.workout_logs) {
      await logStore.put(log);
    }

    const jfStore = tx.objectStore("joint_feedback");
    await jfStore.clear();
    for (const jf of envelope.joint_feedback) {
      await jfStore.put(jf);
    }

    await tx.done;
  }

  async saveMusicBlob(key: string, blob: Blob): Promise<void> {
    const db = await this.getDb();
    await db.put("music_blobs", blob, key);
  }

  async getMusicBlob(key: string): Promise<Blob | undefined> {
    const db = await this.getDb();
    return db.get("music_blobs", key);
  }

  async deleteMusicBlob(key: string): Promise<void> {
    const db = await this.getDb();
    await db.delete("music_blobs", key);
  }
}

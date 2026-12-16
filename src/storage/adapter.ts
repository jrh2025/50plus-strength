import type {
  BackupEnvelope,
  JointFeedback,
  UserPreferences,
  WorkoutLog,
} from "../core/types";

/**
 * 儲存層抽象介面：
 * PWA 階段採用 IndexedDB 實作；未來透過 Tauri v2 上架 Google Play 時，
 * 若需改存原生 SQLite 檔案僅須替換實作，核心與介面程式碼無需更動。
 */
export interface StorageAdapter {
  init(): Promise<void>;
  requestPersistence(): Promise<boolean>;
  getPreferences(): Promise<UserPreferences>;
  savePreferences(prefs: UserPreferences): Promise<void>;
  getWorkoutLogs(): Promise<WorkoutLog[]>;
  saveWorkoutLog(log: WorkoutLog): Promise<void>;
  deleteWorkoutLog(id: string): Promise<void>;
  getJointFeedback(): Promise<JointFeedback[]>;
  saveJointFeedback(entry: JointFeedback): Promise<void>;
  exportSnapshot(): Promise<BackupEnvelope>;
  importSnapshot(envelope: BackupEnvelope): Promise<void>;
  saveMusicBlob(key: string, blob: Blob): Promise<void>;
  getMusicBlob(key: string): Promise<Blob | undefined>;
  deleteMusicBlob(key: string): Promise<void>;
}

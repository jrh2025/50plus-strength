import { IndexedDbStorageAdapter } from "./indexeddb";
import type { StorageAdapter } from "./adapter";

export const storage: StorageAdapter = new IndexedDbStorageAdapter();
export type { StorageAdapter };

import Storage from 'expo-sqlite/kv-store';

/** Async key-value store backed by SQLite (no size limit like SecureStore). Never throws. */
export const kv = {
  async get(key: string): Promise<string | null> {
    try {
      return await Storage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await Storage.setItem(key, value);
    } catch {
      /* storage can be unavailable */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await Storage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

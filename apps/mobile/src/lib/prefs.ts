import * as SecureStore from 'expo-secure-store';

/** Tiny async key-value wrapper for non-secret preferences (language, home filter). Never throws. */
export const prefs = {
  async get(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      /* storage can be unavailable */
    }
  },
};

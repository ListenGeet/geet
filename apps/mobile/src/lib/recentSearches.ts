import { prefs } from './prefs';
export { pushRecent } from './recents';

const KEY = 'geet-searches';

/** Guests keep recent searches on the device, like the web app's `geet-searches`. */
export const guestRecents = {
  async load(): Promise<string[]> {
    try {
      const raw = await prefs.get(KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 20)
        : [];
    } catch {
      return [];
    }
  },
  save: (list: string[]) => prefs.set(KEY, JSON.stringify(list)),
};

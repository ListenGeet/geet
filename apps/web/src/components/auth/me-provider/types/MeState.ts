/* eslint-disable */
// @ts-nocheck
interface MeState {
  me: MeDto | null;
  status: Status;
  setMe: (me: MeDto) => void;
  refresh: () => Promise<void>;
  /** Calls the API as the signed-in person. */
  api: <T>(
    path: string,
    options?: { method?: 'GET' | 'PATCH' | 'PUT' | 'POST' | 'DELETE'; body?: unknown },
  ) => Promise<T>;
}

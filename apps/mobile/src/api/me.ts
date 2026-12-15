import type { Api } from './client';
import type { MeDto, ProfilePatch, UsernameAvailability } from '@/shared/profile';

export const meApi = (api: Api) => ({
  get: () => api<MeDto>('/api/me'),
  patch: (patch: ProfilePatch) => api<MeDto>('/api/me', { method: 'PATCH', body: patch }),
  setUsername: (username: string) =>
    api<{ username: string }>('/api/me/username', { method: 'PUT', body: { username } }),
  usernameAvailable: (username: string) =>
    api<UsernameAvailability>(`/api/usernames/${encodeURIComponent(username)}/available`),
});

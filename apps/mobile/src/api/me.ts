import type { Api } from './client';
import type { MeDto } from './types';
import type { ProfilePatch } from '@/shared/profile';

export const meApi = (api: Api) => ({
  get: () => api<MeDto>('/api/me'),
  patch: (patch: ProfilePatch) => api<MeDto>('/api/me', { method: 'PATCH', body: patch }),
  username: (username: string) =>
    api<{ username: string }>('/api/me/username', { method: 'PUT', body: { username } }),
  deleteAccount: (deleteUploads: boolean) =>
    api<{ deleted: boolean }>('/api/me', {
      method: 'DELETE',
      body: { confirm: 'DELETE', deleteUploads },
    }),
});

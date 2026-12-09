import type { Api } from './client';
import type { MeDto } from './types';
import type { ProfilePatch } from '@/shared/profile';

export const meApi = (api: Api) => ({
  get: () => api<MeDto>('/api/me'),
  patch: (patch: ProfilePatch) => api<MeDto>('/api/me', { method: 'PATCH', body: patch }),
});

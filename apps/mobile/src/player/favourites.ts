import { create } from 'zustand';

/**
 * Optimistic favourite flags for songs seen in this session. The API's `favourite` field on a
 * track seeds the value; the full Favourites list arrives in Phase 3 (`GET /api/favorites`).
 */
export const useFavourites = create<{
  ids: Record<string, boolean>;
  set: (id: string, value: boolean) => void;
}>((set) => ({ ids: {}, set: (id, value) => set((s) => ({ ids: { ...s.ids, [id]: value } })) }));

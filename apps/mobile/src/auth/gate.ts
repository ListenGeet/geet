import { create } from 'zustand';
import { useSession } from './SessionProvider';

/** Reasons and titles from web SignInGate (docs/05). `preview` is the default. */
export type GateReason =
  'preview' | 'favourite' | 'playlist' | 'friends' | 'ask' | 'library' | 'download';

interface GateState {
  reason: GateReason | null;
  open: (reason?: GateReason) => void;
  close: () => void;
}

export const useGateStore = create<GateState>((set) => ({
  reason: null,
  open: (reason = 'preview') => set({ reason }),
  close: () => set({ reason: null }),
}));

/**
 * Guest gate: `requireAuth('favourite')` returns true when signed in, otherwise opens the
 * sign-in gate sheet and returns false. Guests may browse, search and play 40 s previews;
 * favourites, downloads, playlists, jams, chat and the assistant are gated.
 */
export function useRequireAuth(): (reason?: GateReason) => boolean {
  const { status } = useSession();
  const open = useGateStore((s) => s.open);
  return (reason = 'preview') => {
    if (status === 'ready') return true;
    open(reason);
    return false;
  };
}

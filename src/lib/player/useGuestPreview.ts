import { useCallback, useRef } from 'react';
import { isSaved } from '../offline';

export function useGuestPreview({ signedIn, trackId }: { signedIn: boolean; trackId: string | null }) {
  const state = useRef({ signedIn, trackId });
  state.current = { signedIn, trackId };

  const limited = useCallback(() => {
    const { signedIn: member, trackId: id } = state.current;
    return !member && !isSaved(id ?? '');
  }, []);

  const clamp = useCallback((position: number) => (limited() ? Math.min(position, 39) : position), [limited]);

  return { limited, clamp };
}

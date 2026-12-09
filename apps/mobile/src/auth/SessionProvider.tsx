import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { ClerkLoaded, ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { callApi, isUnauthorized, meApi, type Api, type MeDto } from '@/api';

/**
 * guest   = no Clerk session (browse, 40 s previews)
 * ready   = signed in
 * loading = Clerk has not finished loading yet
 */
export type SessionStatus = 'loading' | 'guest' | 'ready';

export interface Session {
  status: SessionStatus;
  me: MeDto | null;
  /** Calls the API with the Clerk token when signed in, as a guest otherwise. */
  api: Api;
  /** Resolves a fresh Clerk session JWT (for Supabase Realtime in later phases). */
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  setMe: (me: MeDto) => void;
}

const Context = createContext<Session | null>(null);
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

function ClerkSession({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, getToken, signOut } = useAuth();
  const queryClient = useQueryClient();
  const status: SessionStatus = !isLoaded ? 'loading' : isSignedIn ? 'ready' : 'guest';

  const token = useCallback(async () => {
    if (!isSignedIn) return null;
    try {
      return await getToken();
    } catch {
      return null;
    }
  }, [getToken, isSignedIn]);

  const api = useCallback<Api>(
    async (path, options) => {
      try {
        return await callApi(path, { ...options, token });
      } catch (err) {
        // Token may have just expired: refresh once, then let the caller show the gate.
        if (isUnauthorized(err) && isSignedIn) {
          const fresh = await getToken({ skipCache: true }).catch(() => null);
          if (fresh) return callApi(path, { ...options, token: async () => fresh });
        }
        throw err;
      }
    },
    [getToken, isSignedIn, token],
  );

  const meQuery = useQuery({
    queryKey: ['me', status],
    queryFn: () => meApi(api).get(),
    enabled: status === 'ready',
    staleTime: 60_000,
  });

  const value = useMemo<Session>(
    () => ({
      status,
      me: status === 'ready' ? (meQuery.data ?? null) : null,
      api,
      getToken: token,
      signOut: async () => {
        await signOut();
        queryClient.clear();
      },
      setMe: (me) => queryClient.setQueryData(['me', 'ready'], me),
    }),
    [api, meQuery.data, queryClient, signOut, status, token],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Used when no Clerk key is configured, so the app still runs as a guest (dev convenience). */
function GuestOnly({ children }: { children: ReactNode }) {
  const value = useMemo<Session>(
    () => ({
      status: 'guest',
      me: null,
      api: (path, options) => callApi(path, { ...options, token: async () => null }),
      getToken: async () => null,
      signOut: async () => undefined,
      setMe: () => undefined,
    }),
    [],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const hasClerk = !!publishableKey;

export function SessionProvider({ children }: { children: ReactNode }) {
  if (!publishableKey) return <GuestOnly>{children}</GuestOnly>;
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <ClerkLoaded>
        <ClerkSession>{children}</ClerkSession>
      </ClerkLoaded>
    </ClerkProvider>
  );
}

export function useSession(): Session {
  const v = useContext(Context);
  if (!v) throw new Error('useSession must be used inside SessionProvider');
  return v;
}

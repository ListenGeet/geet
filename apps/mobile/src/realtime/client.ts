/**
 * One shared Supabase client for Realtime only (chat, jams, presence, typing). Data reads and
 * writes always go through the Geet API. Auth is the Clerk session JWT via Supabase third-party
 * auth, the same as apps/web/src/lib/realtime.ts. Only EXPO_PUBLIC_* values are used.
 *
 * Free-tier budget: the client is created on the first channel and torn down when the last
 * channel is released, so a signed-out or idle app holds no websocket.
 */
import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;
let holders = 0;
let currentToken: (() => Promise<string | null>) | null = null;

export const realtimeConfigured = (): boolean =>
  !!process.env.EXPO_PUBLIC_SUPABASE_URL && !!process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export function retainRealtime(getToken: () => Promise<string | null>): SupabaseClient | null {
  currentToken = getToken;
  if (!realtimeConfigured()) return null;
  if (!client) {
    client = createClient(
      process.env.EXPO_PUBLIC_SUPABASE_URL as string,
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY as string,
      {
        accessToken: async () => (currentToken ? await currentToken() : null),
        realtime: { params: { eventsPerSecond: 10 } },
      },
    );
  }
  holders += 1;
  return client;
}

export function releaseRealtime(): void {
  holders = Math.max(0, holders - 1);
  if (holders === 0 && client) {
    void client.removeAllChannels();
    client = null;
  }
}

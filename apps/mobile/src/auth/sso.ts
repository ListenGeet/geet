/**
 * Finishing a social (Google) sign-in on Android.
 *
 * Why this exists: `useSSO().startSSOFlow` races the browser closing against the redirect event.
 * On Android the Custom Tab closing usually wins, `openAuthSessionAsync` returns `dismiss`, and Clerk
 * silently returns `createdSessionId: null`. The `geet://sso-callback?...` link still arrives, as a
 * route, so the callback route calls `completeSso` to finish the job itself.
 *
 * Pure and injectable so it can be unit tested without Clerk.
 */
export interface SignInLike {
  createdSessionId: string | null;
  firstFactorVerification?: { status?: string | null } | null;
  reload: (params?: { rotatingTokenNonce?: string }) => Promise<unknown>;
}

export interface SignUpLike {
  createdSessionId: string | null;
  status?: string | null;
  create: (params: { transfer: true }) => Promise<unknown>;
}

export interface SsoDeps {
  isSignedIn: boolean;
  signIn: SignInLike;
  signUp: SignUpLike;
  setActive: (params: { session: string }) => Promise<unknown>;
}

export interface SsoParams {
  /** `rotating_token_nonce` from the callback URL. */
  nonce?: string | null;
  /** `created_session_id` from the callback URL, used only if Clerk's own state has none. */
  sessionId?: string | null;
}

export type SsoOutcome =
  { ok: true } | { ok: false; reason: 'no_session' | 'missing_fields' | 'error'; message?: string };

const errorText = (err: unknown): string | undefined => {
  const e = err as {
    errors?: { longMessage?: string; message?: string }[];
    message?: string;
  } | null;
  return e?.errors?.[0]?.longMessage ?? e?.errors?.[0]?.message ?? e?.message;
};

export async function completeSso(deps: SsoDeps, params: SsoParams): Promise<SsoOutcome> {
  if (deps.isSignedIn) return { ok: true };
  try {
    // Pulls the finished sign-in from Clerk. The nonce authorises this native client to read it.
    try {
      await deps.signIn.reload(params.nonce ? { rotatingTokenNonce: params.nonce } : undefined);
    } catch (err) {
      // With no nonce and no sign-in in progress there is nothing to reload; the session id may still work.
      if (!params.sessionId) throw err;
    }
    // First time with this Google account: Clerk asks the client to turn the sign-in into a sign-up.
    if (deps.signIn.firstFactorVerification?.status === 'transferable') {
      await deps.signUp.create({ transfer: true });
      if (deps.signUp.status === 'missing_requirements' && !deps.signUp.createdSessionId) {
        return { ok: false, reason: 'missing_fields' };
      }
    }
    const session =
      deps.signUp.createdSessionId ?? deps.signIn.createdSessionId ?? params.sessionId ?? null;
    if (!session) return { ok: false, reason: 'no_session' };
    await deps.setActive({ session });
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: 'error', message: errorText(err) };
  }
}

let inflight: Promise<SsoOutcome> | null = null;

/** One completion at a time: the sign-in screen and the callback route may both ask. */
export function runSso(deps: SsoDeps, params: SsoParams): Promise<SsoOutcome> {
  inflight ??= completeSso(deps, params).finally(() => {
    inflight = null;
  });
  return inflight;
}

/** How long the sign-in screen waits for the callback route after the browser closes. */
export const SSO_CALLBACK_WAIT_MS = 6000;

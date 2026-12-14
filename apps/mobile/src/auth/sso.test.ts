import { describe, expect, it, vi } from 'vitest';
import { completeSso, type SignInLike, type SignUpLike } from './sso';

const make = (
  over: { signIn?: Partial<SignInLike>; signUp?: Partial<SignUpLike>; isSignedIn?: boolean } = {},
) => {
  const setActive = vi.fn().mockResolvedValue(undefined);
  const signIn: SignInLike = {
    createdSessionId: null,
    firstFactorVerification: { status: 'verified' },
    reload: vi.fn().mockResolvedValue(undefined),
    ...over.signIn,
  };
  const signUp: SignUpLike = {
    createdSessionId: null,
    status: null,
    create: vi.fn().mockResolvedValue(undefined),
    ...over.signUp,
  };
  return {
    deps: { isSignedIn: over.isSignedIn ?? false, signIn, signUp, setActive },
    setActive,
    signIn,
    signUp,
  };
};

describe('completeSso', () => {
  it('does nothing when already signed in', async () => {
    const { deps, setActive } = make({ isSignedIn: true });
    expect(await completeSso(deps, {})).toEqual({ ok: true });
    expect(setActive).not.toHaveBeenCalled();
  });

  it('reloads the sign-in with the nonce and activates its session', async () => {
    const { deps, setActive, signIn } = make({ signIn: { createdSessionId: 'sess_1' } });
    expect(await completeSso(deps, { nonce: 'n1' })).toEqual({ ok: true });
    expect(signIn.reload).toHaveBeenCalledWith({ rotatingTokenNonce: 'n1' });
    expect(setActive).toHaveBeenCalledWith({ session: 'sess_1' });
  });

  it('transfers a first-time Google account into a sign-up', async () => {
    const { deps, setActive, signUp } = make({
      signIn: { firstFactorVerification: { status: 'transferable' } },
      signUp: { createdSessionId: 'sess_new' },
    });
    expect(await completeSso(deps, { nonce: 'n' })).toEqual({ ok: true });
    expect(signUp.create).toHaveBeenCalledWith({ transfer: true });
    expect(setActive).toHaveBeenCalledWith({ session: 'sess_new' });
  });

  it('reports missing sign-up fields instead of failing silently', async () => {
    const { deps, setActive } = make({
      signIn: { firstFactorVerification: { status: 'transferable' } },
      signUp: { status: 'missing_requirements' },
    });
    expect(await completeSso(deps, {})).toEqual({ ok: false, reason: 'missing_fields' });
    expect(setActive).not.toHaveBeenCalled();
  });

  it('falls back to the session id from the callback URL', async () => {
    const { deps, setActive } = make();
    expect(await completeSso(deps, { sessionId: 'sess_url' })).toEqual({ ok: true });
    expect(setActive).toHaveBeenCalledWith({ session: 'sess_url' });
  });

  it('keeps going with the URL session id if reload fails', async () => {
    const { deps, setActive } = make({
      signIn: { reload: vi.fn().mockRejectedValue(new Error('no sign in')) },
    });
    expect(await completeSso(deps, { sessionId: 'sess_url' })).toEqual({ ok: true });
    expect(setActive).toHaveBeenCalled();
  });

  it('says no_session when nothing produced a session', async () => {
    const { deps } = make();
    expect(await completeSso(deps, { nonce: 'n' })).toEqual({ ok: false, reason: 'no_session' });
  });

  it('returns Clerk error text for a real failure', async () => {
    const { deps } = make({
      signIn: {
        reload: vi.fn().mockRejectedValue({ errors: [{ longMessage: 'The nonce is invalid.' }] }),
      },
    });
    expect(await completeSso(deps, { nonce: 'bad' })).toEqual({
      ok: false,
      reason: 'error',
      message: 'The nonce is invalid.',
    });
  });
});

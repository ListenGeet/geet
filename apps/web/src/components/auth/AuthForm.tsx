'use client';

import { useAuth, useSignIn, useSignUp } from '@clerk/nextjs';
import { HandleSSOCallback } from '@clerk/nextjs';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

export type AuthMode = 'login' | 'signup';

function safeDestination(value: string | null, fallback: string) {
  if (!value) return fallback;
  try {
    const origin = typeof window === 'undefined' ? 'https://auth.invalid' : window.location.origin;
    const parsed = new URL(value, origin);
    return parsed.origin === origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : fallback;
  } catch {
    return fallback;
  }
}

export function AuthCallback({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const search = useSearchParams();
  const fallback = mode === 'signup' ? '/onboarding' : '/';
  const destination = useMemo(() => safeDestination(search.get('redirect_url'), fallback), [search, fallback]);
  return (
    <div className="auth-callback" aria-live="polite">
      <span className="auth-spinner" aria-hidden="true" />
      <p>Finishing up…</p>
      <HandleSSOCallback
        navigateToApp={({ session, decorateUrl }) => {
          if (session?.currentTask) return;
          const url = decorateUrl(destination);
          if (url.startsWith('http')) window.location.assign(url);
          else router.replace(url);
        }}
        navigateToSignIn={() => router.replace(`/login?redirect_url=${encodeURIComponent(destination)}`)}
        navigateToSignUp={() => router.replace(`/signup?redirect_url=${encodeURIComponent(destination)}`)}
      />
    </div>
  );
}

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const search = useSearchParams();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);
  const fallback = mode === 'signup' ? '/onboarding' : '/';
  const destination = safeDestination(search.get('redirect_url'), fallback);
  const loaded = authLoaded && !!signIn && !!signUp;
  const title = mode === 'signup' ? 'Create your account' : 'Sign in to Geet';
  const subtitle = mode === 'signup' ? 'Start listening together' : 'Welcome back';

  useEffect(() => {
    const setConnection = () => setOnline(navigator.onLine);
    setConnection();
    window.addEventListener('online', setConnection);
    window.addEventListener('offline', setConnection);
    return () => {
      window.removeEventListener('online', setConnection);
      window.removeEventListener('offline', setConnection);
    };
  }, []);

  useEffect(() => {
    if (loaded && isSignedIn) router.replace(destination);
  }, [loaded, isSignedIn, router, destination]);

  function getError(value: unknown) {
    if (value && typeof value === 'object' && 'message' in value && typeof value.message === 'string') return value.message;
    return 'Something went wrong. Please try again.';
  }

  async function continueWithEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signIn || !signUp) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        const result = await signIn.create({ identifier: email });
        if (result.error) throw result.error;
        const sent = await signIn.emailCode.sendCode();
        if (sent.error) throw sent.error;
      } else {
        const result = await signUp.create({ emailAddress: email });
        if (result.error) throw result.error;
        const sent = await signUp.verifications.sendEmailCode();
        if (sent.error) throw sent.error;
      }
      setStep('code');
    } catch (reason) {
      setError(getError(reason));
    } finally {
      setBusy(false);
    }
  }

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signIn || !signUp) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        const result = await signIn.emailCode.verifyCode({ code });
        if (result.error) throw result.error;
        if (signIn.status === 'complete') {
          const finalized = await signIn.finalize({ navigate: ({ decorateUrl }) => router.replace(decorateUrl(destination)) });
          if (finalized.error) throw finalized.error;
        } else setError('Your account needs another sign-in step. Please use a social sign-in or contact support.');
      } else {
        const result = await signUp.verifications.verifyEmailCode({ code });
        if (result.error) throw result.error;
        if (signUp.status === 'complete') {
          const finalized = await signUp.finalize({ navigate: ({ decorateUrl }) => router.replace(decorateUrl(destination)) });
          if (finalized.error) throw finalized.error;
        } else if (signUp.status === 'missing_requirements') {
          setError('Your account needs additional information. Please contact support to finish creating it.');
        }
      }
    } catch (reason) {
      setError(getError(reason));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!signIn || !signUp) return;
    setBusy(true);
    setError('');
    try {
      const result = mode === 'login' ? await signIn.emailCode.sendCode() : await signUp.verifications.sendEmailCode();
      if (result.error) throw result.error;
      setError('A new code has been sent.');
    } catch (reason) {
      setError(getError(reason));
    } finally {
      setBusy(false);
    }
  }

  async function social(strategy: 'oauth_google' | 'oauth_spotify') {
    if (!signIn || !signUp) return;
    setBusy(true);
    setError('');
    try {
      const callbackUrl = `${window.location.origin}/${mode === 'login' ? 'login' : 'signup'}/sso-callback?redirect_url=${encodeURIComponent(destination)}`;
      const result = mode === 'login'
        ? await signIn.sso({ strategy, redirectUrl: destination, redirectCallbackUrl: callbackUrl })
        : await signUp.sso({ strategy, redirectUrl: destination, redirectCallbackUrl: callbackUrl });
      if (result.error) throw result.error;
    } catch (reason) {
      setError(getError(reason));
      setBusy(false);
    }
  }

  if (!loaded) return <div className="auth-loading" role="status"><span className="auth-spinner" /> Loading sign-in…</div>;
  if (isSignedIn) return <div className="auth-loading" role="status">You’re already signed in. Redirecting…</div>;

  return (
    <div className="auth-card">
      <header className="auth-card-heading">
        <h1>{title}</h1>
        <p>{step === 'code' ? `Enter the 6-digit code sent to ${email}` : subtitle}</p>
      </header>
      {step === 'email' ? <>
        <div className="auth-socials">
          <button type="button" className="auth-social" disabled={busy || !online} onClick={() => void social('oauth_google')}>Continue with Google</button>
          <button type="button" className="auth-social" disabled={busy || !online} onClick={() => void social('oauth_spotify')}>Continue with Spotify</button>
        </div>
        <div className="auth-divider"><span>or</span></div>
        <form onSubmit={continueWithEmail} className="auth-form-fields">
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email address" required />
          <button className="auth-submit" type="submit" disabled={busy || !online || !email.trim()}>{busy ? 'Please wait…' : 'Continue'}</button>
        </form>
      </> : <form onSubmit={verify} className="auth-form-fields auth-code-form">
        <label htmlFor="auth-code">6-digit code</label>
        <input id="auth-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" required />
        <button className="auth-submit" type="submit" disabled={busy || !online || code.length !== 6}>{busy ? 'Verifying…' : 'Verify code'}</button>
        <div className="auth-code-actions"><button type="button" onClick={() => void resend()} disabled={busy || !online}>Resend code</button><button type="button" onClick={() => { setStep('email'); setCode(''); setError(''); }}>Change email</button></div>
      </form>}
      {!online ? <p className="auth-error" role="alert">You’re offline. Reconnect to continue.</p> : null}
      {error ? <p className={error.startsWith('A new code') ? 'auth-notice' : 'auth-error'} role="status">{error}</p> : null}
      {mode === 'signup' ? <div id="clerk-captcha" /> : null}
      <footer className="auth-card-footer">
        {mode === 'login' ? <>Don’t have an account? <Link href={`/signup${search.toString() ? `?${search.toString()}` : ''}`}>Sign up</Link></> : <>Already have an account? <Link href={`/login${search.toString() ? `?${search.toString()}` : ''}`}>Log in</Link></>}
      </footer>
    </div>
  );
}

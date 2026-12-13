import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAuth, useSignIn, useSignUp } from '@clerk/clerk-expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { runSso, type SsoOutcome } from '@/auth/sso';
import { Button } from '@/components/Button';
import { Equalizer } from '@/components/Equalizer';
import { T } from '@/components/Text';
import { useLocale } from '@/i18n';
import { colors } from '@/theme';

/**
 * Return link of the Google sign-in (`geet://sso-callback?...`). On Android the browser closes
 * before Clerk's own flow sees the redirect, so this route finishes the sign-in: reload the
 * sign-in with the nonce, turn a first-time Google account into a sign-up, activate the session.
 * It never fails silently: any problem shows a message and a way back.
 */
export default function SsoCallback() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useLocalSearchParams<{
    rotating_token_nonce?: string;
    created_session_id?: string;
  }>();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const { signIn, setActive, isLoaded: inLoaded } = useSignIn();
  const { signUp, isLoaded: upLoaded } = useSignUp();
  const [failure, setFailure] = useState<SsoOutcome | null>(null);

  const home = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };

  // Signed in by any path (this route, or the sign-in screen's own flow): leave.
  useEffect(() => {
    if (authLoaded && isSignedIn) home();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoaded, isSignedIn]);

  useEffect(() => {
    if (!authLoaded || !inLoaded || !upLoaded || isSignedIn) return;
    let cancelled = false;
    void runSso(
      { isSignedIn: false, signIn, signUp, setActive: (p) => setActive(p) },
      { nonce: params.rotating_token_nonce, sessionId: params.created_session_id },
    ).then((outcome) => {
      if (cancelled) return;
      if (__DEV__) console.log('[sso] callback outcome', outcome);
      if (!outcome.ok) setFailure(outcome);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoaded, inLoaded, upLoaded]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.midnight,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 16,
      }}
    >
      {failure ? (
        <>
          <T variant="h2" style={{ textAlign: 'center' }}>
            {t('auth.googleIncomplete')}
          </T>
          <T
            variant="body"
            color={colors.text2}
            style={{ textAlign: 'center' }}
            accessibilityRole="alert"
          >
            {failure.ok === false && failure.reason === 'missing_fields'
              ? t('auth.googleMissing')
              : (failure.ok === false && failure.message) || t('auth.googleTryAgain')}
          </T>
          <Button
            label={t('action.retry')}
            onPress={() => router.replace({ pathname: '/sign-in', params: { mode: 'in' } })}
          />
          <Button kind="text" label={t('auth.guest')} onPress={home} />
        </>
      ) : (
        <>
          <Equalizer size={48} />
          <T variant="body" color={colors.text2}>
            {t('auth.signingIn')}
          </T>
        </>
      )}
    </View>
  );
}

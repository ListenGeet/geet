import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { isClerkAPIResponseError, useAuth, useSignIn, useSignUp, useSSO } from '@clerk/clerk-expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hasClerk } from '@/auth';
import { runSso, SSO_CALLBACK_WAIT_MS } from '@/auth/sso';
import { Button } from '@/components/Button';
import { T } from '@/components/Text';
import { useLocale } from '@/i18n';
import { cdnAsset } from '@/shared/cdn';
import { colors, radii } from '@/theme';

WebBrowser.maybeCompleteAuthSession();
const wordmark = { uri: cdnAsset('/brand/geet-wordmark-white.png') };

type Step = 'email' | 'code';

function Field({ label, ...rest }: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={{ gap: 6 }}>
      <T variant="meta" color={colors.text2} style={{ fontFamily: 'Inter-600' }}>
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.text3}
        selectionColor={colors.accent}
        style={{
          height: 48,
          borderRadius: radii.input,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.line,
          color: colors.text,
          paddingHorizontal: 14,
          fontFamily: 'Inter-400',
          fontSize: 15,
        }}
        {...rest}
      />
    </View>
  );
}

/** Midnight sign-in screen (doc 01/05): email code, or Google. Sign-up happens automatically for new emails. */
export default function SignInScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  if (!hasClerk) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.midnight,
          justifyContent: 'center',
          padding: 24,
          gap: 16,
        }}
      >
        <T variant="h2">Sign-in is not configured</T>
        <T variant="body" color={colors.text2}>
          Set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in .env and rebuild.
        </T>
        <Button label={t('gate.keep')} kind="secondary" onPress={() => router.back()} />
      </View>
    );
  }
  return <Form insetsTop={insets.top} insetsBottom={insets.bottom} />;
}

function Form({ insetsTop, insetsBottom }: { insetsTop: number; insetsBottom: number }) {
  const { t } = useLocale();
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { startSSOFlow } = useSSO();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [path, setPath] = useState<'in' | 'up'>(mode === 'up' ? 'up' : 'in');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const done = useCallback(() => {
    if (router.canDismiss()) router.dismissAll();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
  const { isSignedIn } = useAuth();
  const signedInRef = useRef(false);
  signedInRef.current = !!isSignedIn;

  // Signed in by any path (this screen, or the sso-callback route): close the sign-in screen.
  useEffect(() => {
    if (isSignedIn) done();
  }, [isSignedIn, done]);

  // Android: bind to Chrome Custom Tabs ahead of time so the Google page opens quickly.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync().catch(() => undefined);
    return () => void WebBrowser.coolDownAsync().catch(() => undefined);
  }, []);
  const messageOf = (err: unknown): string =>
    isClerkAPIResponseError(err)
      ? (err.errors[0]?.longMessage ?? err.errors[0]?.message ?? t('auth.badCode'))
      : t('auth.badCode');

  const sendCode = async () => {
    if (!signInLoaded || !signUpLoaded || !email.trim()) return;
    setBusy(true);
    setError(null);
    try {
      // Try sign-in first. A new email falls through to sign-up, which the web SignIn flow also offers.
      const attempt = await signIn.create({ identifier: email.trim() });
      const factor = attempt.supportedFirstFactors?.find((f) => f.strategy === 'email_code');
      if (!factor || !('emailAddressId' in factor)) throw new Error('no email code factor');
      await signIn.prepareFirstFactor({
        strategy: 'email_code',
        emailAddressId: factor.emailAddressId,
      });
      setPath('in');
      setStep('code');
    } catch (err) {
      if (
        isClerkAPIResponseError(err) &&
        err.errors.some((e) => e.code === 'form_identifier_not_found')
      ) {
        try {
          await signUp.create({ emailAddress: email.trim() });
          await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
          setPath('up');
          setStep('code');
        } catch (inner) {
          setError(messageOf(inner));
        }
      } else setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!signInLoaded || !signUpLoaded || !code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      if (path === 'in') {
        const res = await signIn.attemptFirstFactor({ strategy: 'email_code', code: code.trim() });
        if (res.status === 'complete') {
          await setSignInActive({ session: res.createdSessionId });
          done();
        }
      } else {
        const res = await signUp.attemptEmailAddressVerification({ code: code.trim() });
        if (res.status === 'complete') {
          await setSignUpActive({ session: res.createdSessionId });
          done();
        }
      }
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    if (!signInLoaded || !signUpLoaded) return;
    setBusy(true);
    setError(null);
    let waiting = false;
    try {
      const result = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: AuthSession.makeRedirectUri({ scheme: 'geet', path: 'sso-callback' }),
      });
      if (__DEV__)
        console.log(
          '[sso] startSSOFlow',
          result.authSessionResult?.type,
          !!result.createdSessionId,
        );
      if (result.createdSessionId && result.setActive) {
        await result.setActive({ session: result.createdSessionId });
        done();
        return;
      }
      if (result.authSessionResult?.type === 'success') {
        // Clerk read the redirect but produced no session: finish it ourselves (first-time accounts etc.).
        const outcome = await runSso(
          { isSignedIn: false, signIn, signUp, setActive: (p) => setSignInActive(p) },
          {},
        );
        if (outcome.ok) done();
        else
          setError(
            outcome.reason === 'missing_fields'
              ? t('auth.googleMissing')
              : (outcome.message ?? t('auth.googleTryAgain')),
          );
        return;
      }
      // Android: the browser closed before the redirect event (dismiss or cancel). The return link
      // geet://sso-callback normally arrives next and the sso-callback route finishes the sign-in.
      waiting = true;
      setTimeout(() => {
        if (signedInRef.current) return;
        setBusy(false);
        setError(t('auth.googleTryAgain'));
      }, SSO_CALLBACK_WAIT_MS);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      if (!waiting) setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.midnight }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insetsTop + 32,
          paddingBottom: insetsBottom + 24,
          paddingHorizontal: 24,
          gap: 24,
        }}
      >
        <View style={{ alignItems: 'flex-start', gap: 12 }}>
          <Image
            source={wordmark}
            accessibilityLabel="Geet"
            style={{ height: 40, width: (40 * 1168) / 381 }}
            resizeMode="contain"
          />
          <T variant="body" color={colors.text}>
            {t('tagline.a')}
            <T variant="body" color={colors.accent}>
              {t('tagline.b')}
            </T>
          </T>
        </View>
        <View style={{ gap: 16 }}>
          {step === 'email' ? (
            <>
              <Field
                label={t('auth.email')}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                textContentType="emailAddress"
              />
              <T variant="meta" color={colors.text2}>
                {t('auth.emailHint')}
              </T>
              <Button
                label={t('auth.sendCode')}
                onPress={sendCode}
                loading={busy}
                disabled={!email.trim()}
              />
              <T variant="meta" color={colors.text2} style={{ textAlign: 'center' }}>
                {t('auth.or')}
              </T>
              <Button label={t('auth.google')} kind="secondary" onPress={google} disabled={busy} />
            </>
          ) : (
            <>
              <T variant="body" color={colors.text2}>
                {t('auth.codeSent', { email })}
              </T>
              <Field
                label={t('auth.code')}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={8}
              />
              <Button
                label={t('auth.verify')}
                onPress={verify}
                loading={busy}
                disabled={!code.trim()}
              />
              <Button
                label={t('auth.changeEmail')}
                kind="text"
                onPress={() => {
                  setStep('email');
                  setCode('');
                  setError(null);
                }}
              />
            </>
          )}
          {error ? (
            <T variant="meta" color={colors.danger} accessibilityRole="alert">
              {error}
            </T>
          ) : null}
        </View>
        <View style={{ gap: 8, marginTop: 'auto' }}>
          <T variant="meta" color={colors.text2} style={{ textAlign: 'center' }}>
            {t('auth.legal')}
          </T>
          <Button label={t('auth.guest')} kind="text" onPress={done} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

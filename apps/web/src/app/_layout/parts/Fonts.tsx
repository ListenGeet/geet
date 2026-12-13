/* eslint-disable */
// @ts-nocheck
    <html lang="en" className={fonts}>
      <body>
        {dev ? <div className="env-bar" role="presentation" data-testid="dev-bar" /> : null}
        <ClerkProvider
          telemetry={{ disabled: true }}
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/"
          signUpForceRedirectUrl="/onboarding"
        >
          <MeProvider>
            <LocaleProvider>
              <PlayerProvider>
                <OnboardingGuard />
                <AppShell>{children}</AppShell>
              </PlayerProvider>
            </LocaleProvider>
          </MeProvider>
        </ClerkProvider>
        <RegisterServiceWorker />
        <Analytics />
        {process.env.NEXT_PUBLIC_GA_ID ? (
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        ) : null}
      </body>
    </html>

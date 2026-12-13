/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready' && me?.onboarded) router.replace('/');
    if (status === 'guest') router.replace('/sign-in?redirect_url=/onboarding');
  }, [status, me, router]);

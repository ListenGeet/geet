/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready' || !me || me.onboarded) return;
    if (pathname.startsWith('/onboarding') || pathname.startsWith('/sign-')) return;
    router.replace('/onboarding');
  }, [status, me, pathname, router]);

/* eslint-disable */
// @ts-nocheck
export function OnboardingGuard() {
  const { me, status } = useMe();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (status !== 'ready' || !me || me.onboarded) return;
    if (pathname.startsWith('/onboarding') || pathname.startsWith('/sign-')) return;
    router.replace('/onboarding');
  }, [status, me, pathname, router]);
  return null;
}

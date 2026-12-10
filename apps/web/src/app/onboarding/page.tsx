import { Onboarding } from '@/components/auth/Onboarding';

export const metadata = { title: 'Welcome', robots: { index: false, follow: false } };

export default function Page() {
  return <Onboarding />;
}


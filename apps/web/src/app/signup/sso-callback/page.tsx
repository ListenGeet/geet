import { Suspense } from 'react';
import { AuthCallback } from '@/components/auth/AuthForm';
import { AuthShell } from '@/components/auth/AuthShell';

export const metadata = { title: 'Creating account', robots: { index: false, follow: false } };

export default function Page() {
  return <AuthShell><Suspense fallback={<div className="auth-loading">Finishing sign-up…</div>}><AuthCallback mode="signup" /></Suspense></AuthShell>;
}

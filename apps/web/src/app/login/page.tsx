import { Suspense } from 'react';
import AuthForm from '@/components/auth/AuthForm';
import { AuthShell } from '@/components/auth/AuthShell';

export const metadata = { title: 'Sign in', robots: { index: false, follow: false } };

export default function Page() {
  return <AuthShell><Suspense fallback={<div className="auth-loading">Loading sign-in…</div>}><AuthForm mode="login" /></Suspense></AuthShell>;
}

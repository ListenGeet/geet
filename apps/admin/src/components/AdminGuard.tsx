'use client';

import { SignOutButton } from '@clerk/nextjs';
import type { ReactNode } from 'react';
import { useMe } from '@/components/MeProvider';

/** Display only. The API checks the admin role on every request. */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { status, me, refresh } = useMe();
  if (status === 'guest')
    return (
      <main className="admin-page">
        <p>Sign in to continue.</p>
        <a className="btn btn-primary" href="/sign-in">
          Sign in
        </a>
      </main>
    );
  if (status === 'error')
    return (
      <main className="admin-page">
        <p role="alert">Could not load your account.</p>
        <button className="btn btn-secondary" type="button" onClick={() => void refresh()}>
          Try again
        </button>
      </main>
    );
  if (status !== 'ready')
    return (
      <main className="admin-page" aria-busy="true">
        <p>Loading your account…</p>
      </main>
    );
  if (me?.role !== 'admin')
    return (
      <main className="admin-page">
        <h1>This is for admins.</h1>
        <SignOutButton redirectUrl="/sign-in">
          <button className="btn btn-secondary" type="button">
            Sign out
          </button>
        </SignOutButton>
      </main>
    );
  return <>{children}</>;
}

import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from './AdminGuard';

const state = vi.hoisted(() => ({ status: 'ready', me: { role: 'user' } }));
vi.mock('@/components/MeProvider', () => ({ useMe: () => state }));
vi.mock('@clerk/nextjs', () => ({
  SignOutButton: ({ children }: { children: ReactNode }) => children,
}));
afterEach(cleanup);

const show = () =>
  render(
    <AdminGuard>
      <p>secret dashboard</p>
    </AdminGuard>,
  );

describe('AdminGuard', () => {
  it.each([
    ['ready', 'user', 'This is for admins.'],
    ['guest', 'user', 'Sign in to continue.'],
    ['loading', 'user', 'Loading your account…'],
  ])('hides the dashboard when %s as %s', (status, role, text) => {
    state.status = status;
    state.me = { role };
    show();
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByText('secret dashboard')).toBeNull();
  });

  it('shows the dashboard to an admin', () => {
    state.status = 'ready';
    state.me = { role: 'admin' };
    show();
    expect(screen.getByText('secret dashboard')).toBeTruthy();
  });
});

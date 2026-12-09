import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  me: { username: 'geetuser', displayName: 'Geet User', avatarUrl: null },
}));

vi.mock('@clerk/nextjs', () => ({ useClerk: () => ({ signOut: mocks.signOut }) }));
vi.mock('./MeProvider', () => ({
  useMe: () => ({ me: mocks.me, status: 'ready' }),
}));
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { AccountMenu } from './AccountMenu';

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe('AccountMenu', () => {
  it('opens from the avatar and shows account details and actions', () => {
    render(<AccountMenu />);

    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));

    expect(screen.getByText('Geet User')).toBeTruthy();
    expect(screen.getByText('@geetuser')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'My account' }).getAttribute('href')).toBe(
      '/profile',
    );
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Account options' })).toBeNull();
  });

  it('signs out to the home page', () => {
    render(<AccountMenu />);
    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(mocks.signOut).toHaveBeenCalledWith({ redirectUrl: '/' });
  });
});

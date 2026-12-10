import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Join a ListenGeet jam',
  description: 'Join your friends to listen to songs together on ListenGeet.',
};

export default function SharedJamLayout({ children }: { children: React.ReactNode }) {
  return children;
}


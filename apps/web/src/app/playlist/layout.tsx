import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Your music playlist',
  description: 'Listen to songs from your playlist on ListenGeet.',
};

export default function PlaylistLayout({ children }: { children: React.ReactNode }) {
  return children;
}

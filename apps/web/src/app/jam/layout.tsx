import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Listen together in a jam',
  description: 'Join a ListenGeet jam and listen to songs together with friends.',
};

export default function JamLayout({ children }: { children: React.ReactNode }) {
  return children;
}


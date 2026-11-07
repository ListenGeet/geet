import { notFound } from 'next/navigation';

/** Developer tools (e.g. /dev/realtime) exist only outside production builds. */
export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}

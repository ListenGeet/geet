'use client';
import { AppProvider, ToastProvider } from '@/lib/app';
import { PlayerProvider } from '@/lib/player';
import { RemoteProvider } from './Remote';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider><ToastProvider><PlayerProvider><RemoteProvider>{children}</RemoteProvider></PlayerProvider></ToastProvider></AppProvider>
  );
}

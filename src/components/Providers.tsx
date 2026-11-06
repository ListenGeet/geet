'use client';
import { AppProvider, ToastProvider } from '@/lib/app';
import { FavProvider } from '@/lib/favs';
import { PlayerProvider } from '@/lib/player';
import { RemoteProvider } from './Remote';
import { ConfirmProvider } from './ui';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <ToastProvider>
        <ConfirmProvider>
          <FavProvider>
            <PlayerProvider>
              <RemoteProvider>{children}</RemoteProvider>
            </PlayerProvider>
          </FavProvider>
        </ConfirmProvider>
      </ToastProvider>
    </AppProvider>
  );
}

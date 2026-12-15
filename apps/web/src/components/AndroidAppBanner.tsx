'use client';

import { X } from '@phosphor-icons/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';

const dismissedKey = 'geet-android-app-banner-dismissed';

export function AndroidAppBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isAndroid = /Android/i.test(navigator.userAgent);
    const isInstalled =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(dismissedKey) === '1';
    } catch {
      // Storage may be unavailable; the banner can still be dismissed for this visit.
    }
    setVisible(isAndroid && !isInstalled && !dismissed);
  }, []);

  if (!visible) return null;

  return (
    <aside className="android-app-banner" aria-label="Geet Android app">
      <Link href="/download">Get the Geet Android app</Link>
      <button
        type="button"
        className="btn-icon"
        aria-label="Dismiss Android app banner"
        onClick={() => {
          try {
            localStorage.setItem(dismissedKey, '1');
          } catch {
            // Keep the dismissal for this visit when storage is unavailable.
          }
          setVisible(false);
        }}
      >
        <Icon icon={X} size={18} />
      </button>
    </aside>
  );
}

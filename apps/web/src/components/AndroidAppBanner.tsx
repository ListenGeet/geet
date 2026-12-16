'use client';

import { X } from '@phosphor-icons/react';
import { ANDROID_PACKAGE } from '@geet/shared';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { cdnAsset } from '@/lib/cdn';

const dismissedKey = 'geet-android-app-banner-dismissed';
const dismissalDuration = 14 * 24 * 60 * 60 * 1000;

function isAndroidBrowser(userAgent: string): boolean {
  const isWebView = /(?:;\s*wv\b|\bwv\)|Version\/[\d.]+.*Mobile Safari)/i.test(userAgent);
  return /Android/i.test(userAgent) && !isWebView;
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches
  );
}

function isSharedPage(pathname: string): boolean {
  return ['/t/', '/j/', '/playlist/', '/artist/', '/album/', '/u/'].some((prefix) =>
    pathname.startsWith(prefix),
  );
}

function appLink(pathname: string, userAgent: string): string {
  if (!/Chrome\/[\d.]+/i.test(userAgent) || /(?:Edg|OPR|SamsungBrowser|CriOS)\//i.test(userAgent))
    return '/download';

  const path = `${pathname}${window.location.search}`;
  const fallback = encodeURIComponent(`${window.location.origin}/download`);
  return `intent://${window.location.host}${path}#Intent;scheme=https;package=${ANDROID_PACKAGE};S.browser_fallback_url=${fallback};end`;
}

function isDismissed(): boolean {
  try {
    const stored = localStorage.getItem(dismissedKey);
    if (stored === '1') {
      localStorage.setItem(dismissedKey, String(Date.now() + dismissalDuration));
      return true;
    }
    const expiresAt = Number(stored);
    return Number.isFinite(expiresAt) && expiresAt > Date.now();
  } catch {
    return false;
  }
}

export function AndroidAppBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [href, setHref] = useState('/download');

  useEffect(() => {
    const userAgent = navigator.userAgent;
    const inWebView =
      /;\s*wv\b|\bwv\)/i.test(userAgent) ||
      'ReactNativeWebView' in window ||
      'geetAndroidApp' in window;
    const show =
      pathname !== '/download' &&
      !pathname.startsWith('/download/') &&
      isAndroidBrowser(userAgent) &&
      !inWebView &&
      !isStandalone() &&
      !isDismissed();

    setVisible(show);
    if (show) setHref(appLink(pathname, userAgent));
  }, [pathname]);

  if (!visible) return null;

  const sharedPage = isSharedPage(pathname);
  const dismiss = () => {
    try {
      localStorage.setItem(dismissedKey, String(Date.now() + dismissalDuration));
    } catch {
      // The banner still stays dismissed for this visit when storage is unavailable.
    }
    setVisible(false);
  };

  return (
    <aside
      className={`android-app-banner ${sharedPage ? 'android-app-banner-slim' : ''}`}
      aria-label="Geet Android app"
    >
      <div className="android-app-banner-inner">
        <div className="android-app-banner-brand">
          <img src={cdnAsset('/icons/mobile/icon-192.png')} alt="" width={44} height={44} />
          <img
            src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
            alt="Geet"
            width={67}
            height={22}
          />
        </div>
        <div className="android-app-banner-copy">
          {sharedPage ? (
            <p>Open in the Geet app</p>
          ) : (
            <>
              <h2>Geet is better on the app</h2>
              <ul>
                <li>Offline listening</li>
                <li>Plays with the screen off</li>
                <li>Jam and chat alerts</li>
              </ul>
            </>
          )}
        </div>
        <a className="btn btn-primary btn-sm android-app-banner-action" href={href}>
          {sharedPage ? 'Open in app' : 'Get the app'}
        </a>
        <button
          type="button"
          className="btn-icon android-app-banner-close"
          aria-label="Dismiss Android app banner"
          onClick={dismiss}
        >
          <Icon icon={X} size={18} />
        </button>
      </div>
    </aside>
  );
}

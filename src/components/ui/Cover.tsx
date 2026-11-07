'use client';

import { useState } from 'react';

/** Stable hue (0-359) derived from an id. Used for generated covers and the player's ambient glow. */
export function coverHue(id: string) {
  return ((id.charCodeAt(0) || 0) * 7 + (id.charCodeAt(3) || 0) * 13) % 360;
}

export function Cover({
  id,
  has,
  size = 48,
  playlist = false,
  className = '',
  eager = false,
}: {
  id: string;
  has: boolean;
  size?: number;
  playlist?: boolean;
  className?: string;
  eager?: boolean;
}) {
  const src = `/api/cover/${id}${playlist ? '?type=playlist' : ''}`;
  const [badSrc, setBadSrc] = useState<string | null>(null);
  const radius = size >= 200 ? 8 : 4;
  const style = { width: size, height: size, minWidth: size, borderRadius: radius };
  if (!has || badSrc === src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/illustrations/cover-fallback.svg"
        alt=""
        style={style}
        className={`object-cover ring-1 ring-inset ring-white/10 ${className}`}
      />
    );

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      onError={() => setBadSrc(src)}
      style={style}
      className={`object-cover bg-plum2 ring-1 ring-inset ring-white/10 ${className}`}
    />
  );
}

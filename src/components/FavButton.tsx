'use client';
import { Heart } from 'lucide-react';
import { SignInButton } from '@clerk/nextjs';
import { useApp } from '@/lib/app';
import { useFavs } from '@/lib/favs';

/** Heart toggle. Guests are asked to sign in. */
export default function FavButton({
  trackId,
  size = 20,
  className = '',
}: {
  trackId: string;
  size?: number;
  className?: string;
}) {
  const { signedIn } = useApp();
  const { isFav, toggle } = useFavs();
  const on = isFav(trackId);
  const base = `grid place-items-center rounded-full size-12 transition active:scale-90 ${on ? 'text-accent' : 'text-dim hover:text-mist'} ${className}`;
  if (!signedIn)
    return (
      <SignInButton mode="modal">
        <button className={base} aria-label="Sign in to add to favourites">
          <Heart size={size} />
        </button>
      </SignInButton>
    );
  return (
    <button
      className={base}
      onClick={() => toggle(trackId)}
      aria-pressed={on}
      aria-label={on ? 'Remove from favourites' : 'Add to favourites'}
    >
      <Heart size={size} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

'use client';
import { useEffect, useRef } from 'react';
import { SignInButton, SignUpButton } from '@clerk/nextjs';
import { Lock } from 'lucide-react';
import { usePlayer } from '@/lib/player';
import { useApp } from '@/lib/app';
import { Modal } from './ui';

/** Shown when a guest's ~40 s preview ends. Plays a short clip recorded by the project team (public/audio/signin-prompt.mp3). */
export default function SignInPrompt() {
  const { signInPrompt, closePrompt, current } = usePlayer();
  const { cfg } = useApp();
  const clip = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!signInPrompt) return;
    const a = new Audio('/audio/signin-prompt.mp3');
    clip.current = a;
    a.play().catch(() => {});
    return () => {
      a.pause();
    };
  }, [signInPrompt]);
  if (!signInPrompt) return null;
  return (
    <Modal title="Keep listening" onClose={closePrompt}>
      <div className="grid place-items-center size-12 rounded-full bg-accent/15 text-accent mb-3">
        <Lock size={22} />
      </div>
      <p className="text-[15px]">
        That was a {cfg.previewSeconds}-second preview{current ? ` of “${current.title}”` : ''}. Sign up free
        to hear full songs, make playlists, chat with friends and start jams.
      </p>
      <div className="flex gap-2 mt-5">
        <SignUpButton mode="modal">
          <button className="btn btn-primary flex-1">Sign up free</button>
        </SignUpButton>
        <SignInButton mode="modal">
          <button className="btn btn-ghost flex-1">Sign in</button>
        </SignInButton>
      </div>
    </Modal>
  );
}

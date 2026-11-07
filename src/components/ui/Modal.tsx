'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Dialog: Esc closes, focus is trapped inside and returned afterwards, background scroll is locked, and on phones it can be swiped down. */
export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first =
      box.current?.querySelector<HTMLElement>('input,textarea,select') ??
      box.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !box.current) return;
      const els = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null,
      );
      if (!els.length) return;
      const a = els[0],
        z = els[els.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    };
    window.addEventListener('keydown', k);
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = prevOverflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-end md:place-items-center bg-ink/70 backdrop-blur-sm p-0 md:p-6 animate-fade"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        ref={box}
        onTouchStart={(e) => {
          startY.current = box.current && box.current.scrollTop === 0 ? e.touches[0].clientY : null;
        }}
        onTouchEnd={(e) => {
          if (startY.current !== null && e.changedTouches[0].clientY - startY.current > 90) onClose();
          startY.current = null;
        }}
        className={`card !bg-plum2 w-full ${wide ? 'md:max-w-2xl' : 'md:max-w-md'} max-h-[88vh] overflow-y-auto overscroll-contain rounded-b-none rounded-t-xl md:rounded-xl p-6 pt-3 md:pt-6 pb-[calc(1.5rem+var(--safe-b))] md:pb-6 shadow-2xl animate-sheet`}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 md:hidden" aria-hidden />
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="grid place-items-center size-12 -mr-3 rounded-full text-dim hover:text-mist hover:bg-white/10 transition"
            aria-label="Close"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

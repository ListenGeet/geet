'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { X, Music2, ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';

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
  // eslint-disable-next-line @next/next/no-img-element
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
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ───────── In-app confirmation (replaces the browser's confirm() popup) ───────── */
type ConfirmOpts = { title: string; body?: string; confirmLabel?: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(() => Promise.resolve(false));
/** `const confirm = useConfirm(); if (!(await confirm({ title: 'Delete?', danger: true }))) return;` */
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [req, setReq] = useState<(ConfirmOpts & { done: (v: boolean) => void }) | null>(null);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((res) => setReq({ ...o, done: res })), []);
  const finish = (v: boolean) => {
    req?.done(v);
    setReq(null);
  };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {req && (
        <Modal title={req.title} onClose={() => finish(false)}>
          {req.body && <p className="text-sm text-dim leading-relaxed mb-5">{req.body}</p>}
          <div className="flex gap-2 justify-end">
            <button className="btn btn-ghost" onClick={() => finish(false)}>
              Cancel
            </button>
            <button
              className={`btn ${req.danger ? 'btn-danger !bg-warn/10' : 'btn-primary'}`}
              onClick={() => finish(true)}
            >
              {req.confirmLabel ?? 'Confirm'}
            </button>
          </div>
        </Modal>
      )}
    </ConfirmCtx.Provider>
  );
}

/* ───────── Horizontal shelf with section header and arrow buttons on desktop ───────── */
export function Shelf({
  title,
  label,
  action,
  children,
  loading = false,
  round = false,
}: {
  title: string;
  label?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
  loading?: boolean;
  round?: boolean;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (el) setEdge({ l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, children, loading]);
  const go = (d: number) =>
    ref.current?.scrollBy({ left: d * Math.max(240, ref.current.clientWidth * 0.8), behavior: 'smooth' });
  return (
    <section className="mb-10 contain-paint" aria-label={label ?? title}>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <h2 className="font-display text-2xl md:text-[28px]" style={{ fontWeight: 700 }}>
          {title}
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          {action}
          <span className="hidden md:flex gap-1">
            <button
              onClick={() => go(-1)}
              disabled={!edge.l}
              aria-label={`Scroll ${title} left`}
              className="grid place-items-center size-12 rounded-full bg-plum2 hover:bg-[#2f2f2f] disabled:opacity-30 transition"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => go(1)}
              disabled={!edge.r}
              aria-label={`Scroll ${title} right`}
              className="grid place-items-center size-12 rounded-full bg-plum2 hover:bg-[#2f2f2f] disabled:opacity-30 transition"
            >
              <ChevronRight size={18} />
            </button>
          </span>
        </div>
      </div>
      <ul
        ref={ref}
        onScroll={measure}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-4 pb-3 -mx-4 px-4 md:mx-0 md:px-0 no-scrollbar overscroll-x-contain"
      >
        {loading
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <li key={i} className={`${round ? 'w-28' : 'w-40'} shrink-0 animate-pulse`} aria-hidden>
                <div
                  className={`${round ? 'size-20 mx-auto rounded-full' : 'aspect-square rounded-lg'} bg-white/[.06] mb-2`}
                />
                <div className="h-3 rounded-full bg-white/[.07] w-3/4 mb-1.5 mx-auto md:mx-0" />
                <div className="h-2.5 rounded-full bg-white/[.04] w-1/2 mx-auto md:mx-0" />
              </li>
            ))
          : children}
      </ul>
    </section>
  );
}

export function Empty({
  title,
  hint,
  action,
  illustration,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  illustration?: string;
}) {
  return (
    <div className="text-center py-16 px-6">
      {illustration ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={illustration} alt="" className="mx-auto mb-4 h-40 w-60 max-w-full object-contain" />
      ) : (
        <div className="mx-auto mb-4 grid place-items-center size-16 rounded-full bg-plum2 text-dim">
          <Music2 size={28} strokeWidth={1.6} />
        </div>
      )}
      <p className="font-display text-2xl font-bold">{title}</p>
      {hint && <p className="text-sm text-dim mt-2 max-w-sm mx-auto leading-relaxed">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Loading placeholder: skeleton rows that match the shape of a track list. */
export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="space-y-1 py-1" aria-busy="true">
      <span className="sr-only">{label}…</span>
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="flex items-center gap-3 px-2 py-2 animate-pulse"
          style={{ opacity: 1 - i * 0.16 }}
        >
          <div className="size-12 rounded bg-white/[.08]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 rounded-full bg-white/[.07] w-2/5" />
            <div className="h-2.5 rounded-full bg-white/[.04] w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <header className="mb-7 md:mb-9">
      <h1 className="text-3xl md:text-5xl">{children}</h1>
      {sub && <p className="text-dim text-[15px] mt-3 max-w-xl leading-relaxed">{sub}</p>}
    </header>
  );
}

export function Bars() {
  return (
    <span className="inline-flex items-end gap-[2px] h-4 w-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className="eqbar w-[3px] bg-accent rounded-sm" style={{ height: '60%' }} />
      ))}
    </span>
  );
}

/** Round profile picture (fetched from Clerk and stored on the profile). Falls back to the person's initial. */
export function Avatar({
  src,
  name,
  size = 48,
  className = '',
}: {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  const [bad, setBad] = useState(false);
  const style = { width: size, height: size, minWidth: size };
  if (!src || bad) {
    const hue = coverHue(name || 'x');
    return (
      <span
        style={{
          ...style,
          background: `linear-gradient(150deg, hsl(${hue} 45% 34%), hsl(${(hue + 40) % 360} 50% 18%))`,
          fontSize: size * 0.4,
        }}
        className={`grid place-items-center rounded-full font-semibold text-white/90 ring-1 ring-inset ring-white/10 select-none ${className}`}
        aria-hidden
      >
        {(name.trim()[0] || '?').toUpperCase()}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setBad(true)}
      style={style}
      className={`rounded-full object-cover bg-plum2 ring-1 ring-inset ring-white/10 ${className}`}
    />
  );
}

/** Spotify-style header: a gradient tinted from the item's hue that bleeds to the page edges. No image sampling, no requests. */
export function Hero({ id, children }: { id: string; children: React.ReactNode }) {
  const h = coverHue(id || 'x');
  return (
    <div
      className="-mx-4 md:-mx-10 -mt-8 md:-mt-10 px-4 md:px-10 pt-8 md:pt-10 pb-6 mb-4"
      style={{
        background: `linear-gradient(180deg, hsl(${h} 38% 30%) 0%, hsl(${h} 30% 18%) 55%, #121212 100%)`,
      }}
    >
      {children}
    </div>
  );
}

/** The one primary action of a screen: 56px green circle. */
export function PlayFab({
  onClick,
  disabled,
  playing = false,
  label = 'Play',
}: {
  onClick: () => void;
  disabled?: boolean;
  playing?: boolean;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={playing ? 'Pause' : label}
      className="grid place-items-center size-14 shrink-0 rounded-full bg-accent text-black shadow-glow transition hover:scale-105 hover:bg-accent2 active:scale-95 disabled:opacity-45 disabled:hover:scale-100"
    >
      {playing ? (
        <Pause size={24} fill="currentColor" />
      ) : (
        <Play size={24} fill="currentColor" className="ml-0.5" />
      )}
    </button>
  );
}

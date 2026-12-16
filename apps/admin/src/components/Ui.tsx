'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type ConfirmOptions = { title: string; body: string; ok: string; danger?: boolean };
type Ui = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  toast: (message: string, undo?: () => void | Promise<void>) => void;
};
const Ctx = createContext<Ui | null>(null);

export function useUi(): Ui {
  const ui = useContext(Ctx);
  if (!ui) throw new Error('useUi must be used inside UiProvider');
  return ui;
}

/** Confirmation dialog and toast-with-undo, shared by every admin screen. */
export function UiProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<(ConfirmOptions & { done: (ok: boolean) => void }) | null>(
    null,
  );
  const [toast, setToast] = useState<{ message: string; undo?: () => void | Promise<void> } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => setDialog({ ...options, done: resolve })),
    [],
  );
  const show = useCallback((message: string, undo?: () => void | Promise<void>) => {
    clearTimeout(timer.current);
    setToast({ message, undo });
    timer.current = setTimeout(() => setToast(null), 8000);
  }, []);

  const close = (ok: boolean) => {
    dialog?.done(ok);
    setDialog(null);
  };
  useEffect(() => {
    if (!dialog) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dialog.done(false);
        setDialog(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog]);

  return (
    <Ctx.Provider value={{ confirm, toast: show }}>
      {children}
      {dialog ? (
        <div className="ad-scrim">
          <div
            className="ad-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ad-dialog-title"
            aria-describedby="ad-dialog-body"
          >
            <h2 id="ad-dialog-title">{dialog.title}</h2>
            <p id="ad-dialog-body">{dialog.body}</p>
            <div className="ad-row ad-end">
              <button type="button" className="ad-btn" autoFocus onClick={() => close(false)}>
                Cancel
              </button>
              <button
                type="button"
                className={dialog.danger ? 'ad-btn ad-danger' : 'ad-btn ad-primary'}
                onClick={() => close(true)}
              >
                {dialog.ok}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {toast ? (
        <div className="ad-toast" role="status">
          <span>{toast.message}</span>
          {toast.undo ? (
            <button
              type="button"
              onClick={() => {
                const undo = toast.undo;
                setToast(null);
                void undo?.();
              }}
            >
              Undo
            </button>
          ) : null}
        </div>
      ) : null}
    </Ctx.Provider>
  );
}

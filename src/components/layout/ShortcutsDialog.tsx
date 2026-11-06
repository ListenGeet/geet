'use client';
import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SHORTCUTS_EVENT, SHORTCUT_LIST } from '@/lib/shortcuts';

/** The "?" help list. Mounted once in the Shell; open it with openShortcuts() from anywhere. */
export default function ShortcutsDialog() {
  const t = useTranslations('shortcuts');
  const tc = useTranslations('common');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(SHORTCUTS_EVENT, show);
    return () => window.removeEventListener(SHORTCUTS_EVENT, show);
  }, []);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[59] bg-black/60 animate-fade" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-[60] max-h-[85dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-plum p-5 shadow-2xl outline-none animate-sheet"
        >
          <div className="mb-3 flex items-center justify-between">
            <Dialog.Title className="text-lg font-extrabold">{t('title')}</Dialog.Title>
            <Dialog.Close
              className="grid size-11 place-items-center rounded-lg text-dim hover:text-mist"
              aria-label={tc('close')}
            >
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <dl className="divide-y divide-white/[.08]">
            {SHORTCUT_LIST.map(({ id, combos }) => (
              <div key={id} className="flex items-center justify-between gap-4 py-3">
                <dt className="min-w-0 text-sm leading-snug text-mist">{t(id)}</dt>
                <dd className="flex shrink-0 flex-wrap items-center justify-end gap-x-2 gap-y-1">
                  {combos.map((combo, i) => (
                    <span key={i} className="flex items-center gap-1">
                      {combo.map((k) => (
                        <kbd
                          key={k}
                          className="min-w-7 rounded-md border border-white/15 bg-plum2 px-2 py-1 text-center text-xs font-bold"
                        >
                          {k === 'space' ? t('space') : k}
                        </kbd>
                      ))}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

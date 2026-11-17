'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { listSaved, removeOffline, type SavedTrack } from '@/lib/offline';
import { fmtBytes } from '@/lib/format';
import { useConfirm } from '@/components/ui';
import Section from './Section';

/** Songs saved on this device: how many, how much space, and a way to clear them. Saving itself happens from a song's ⋯ menu. */
export default function DownloadsSection() {
  const t = useTranslations('settings.offline');
  const confirm = useConfirm();
  const [items, setItems] = useState<SavedTrack[]>([]);
  useEffect(() => {
    const read = () => setItems(listSaved());
    read();
    window.addEventListener('lg-offline', read);
    return () => window.removeEventListener('lg-offline', read);
  }, []);
  const bytes = items.reduce((sum, s) => sum + s.bytes, 0);

  async function removeAll() {
    const ok = await confirm({
      title: t('removeTitle'),
      body: t('removeBody'),
      confirmLabel: t('removeConfirm'),
      danger: true,
    });
    if (!ok) return;
    for (const s of items) await removeOffline(s.id);
    setItems(listSaved());
  }

  return (
    <Section title={t('title')}>
      <p className="text-[15px] leading-snug">
        {t('saved', { count: items.length })}
        {items.length > 0 && <span className="text-dim"> · {t('used', { size: fmtBytes(bytes) })}</span>}
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/library#downloads" className="btn btn-ghost">
          {t('manage')}
        </Link>
        {items.length > 0 && (
          <button type="button" className="btn btn-ghost" onClick={removeAll}>
            {t('removeAll')}
          </button>
        )}
      </div>
    </Section>
  );
}

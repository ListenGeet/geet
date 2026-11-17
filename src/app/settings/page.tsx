import { getTranslations } from 'next-intl/server';
import SettingsPage from '@/features/settings/SettingsPage';

export async function generateMetadata() {
  const t = await getTranslations('settings');
  return { title: t('title') };
}

export default function Page() {
  return <SettingsPage />;
}

import { useSession } from '@/auth';
import { GateScreen } from '@/components/GateScreen';
import { useLocale } from '@/i18n';
import { Library } from '@/screens/Library';

export default function LibraryTab() {
  const { status } = useSession();
  const { t } = useLocale();
  if (status === 'ready') return <Library />;
  return <GateScreen title={t('nav.library')} gateKey="gate.library" signedIn={false} />;
}

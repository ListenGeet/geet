import { useSession } from '@/auth';
import { GateScreen } from '@/components/GateScreen';
import { useLocale } from '@/i18n';

export default function Library() {
  const { status } = useSession();
  const { t } = useLocale();
  return (
    <GateScreen title={t('nav.library')} gateKey="gate.library" signedIn={status === 'ready'} />
  );
}

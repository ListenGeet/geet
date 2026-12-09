import { useSession } from '@/auth';
import { GateScreen } from '@/components/GateScreen';
import { useLocale } from '@/i18n';

export default function Assistant() {
  const { status } = useSession();
  const { t } = useLocale();
  return <GateScreen title={t('nav.ask')} gateKey="gate.ask" signedIn={status === 'ready'} />;
}

import { Switch, View } from 'react-native';
import { useLocale, type StringKey } from '@/i18n';
import { PUSH_CATEGORIES, type PushCategory } from '@/push/logic';
import { usePush, type PushResult } from '@/push/usePush';
import { colors } from '@/theme';
import { T } from './Text';
import { toast } from './Toast';

const LABEL: Record<PushCategory, StringKey> = {
  messages: 'push.cat.messages',
  friend_requests: 'push.cat.friend_requests',
  jams: 'push.cat.jams',
  suggestions: 'push.cat.suggestions',
};

function SwitchRow({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View
      style={{
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <T variant="body">{label}</T>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ false: colors.lineStrong, true: colors.accent }}
        thumbColor={colors.text}
      />
    </View>
  );
}

/** Push on/off for this phone plus the four categories the API understands. Hidden when the build has no push. */
export function NotificationSettings() {
  const { t } = useLocale();
  const push = usePush();
  if (!push.available) return null;
  const on = push.registered && push.permission === 'granted';

  const report = (r: PushResult) => {
    if (r === 'blocked') toast(t('push.blocked'));
    else if (r === 'unavailable') toast(t('push.unavailable'));
    else if (r === 'error') toast(t('push.failed'));
  };

  return (
    <View style={{ gap: 4 }}>
      <T variant="caption" color={colors.text2}>
        {t('push.settings')}
      </T>
      <SwitchRow
        label={t('push.thisPhone')}
        value={on}
        disabled={push.busy}
        onChange={(v) => void (v ? push.enable().then(report) : push.disable())}
      />
      {on
        ? PUSH_CATEGORIES.map((c) => (
            <SwitchRow
              key={c}
              label={t(LABEL[c])}
              value={push.prefs[c]}
              disabled={push.busy}
              onChange={(v) => void push.savePrefs({ ...push.prefs, [c]: v }).then(report)}
            />
          ))
        : null}
    </View>
  );
}

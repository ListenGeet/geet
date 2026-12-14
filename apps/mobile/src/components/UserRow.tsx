import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useLocale } from '@/i18n';
import { personName } from '@/lib/people';
import type { UserSummary } from '@/shared/social';
import { colors, layout } from '@/theme';
import { Avatar } from './Avatar';
import { T } from './Text';

/** 64 px row: avatar 40, name, optional second line, optional trailing control. */
export function UserRow({
  user,
  subtitle,
  right,
  onPress,
  label,
}: {
  user: Pick<UserSummary, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  subtitle?: string | null;
  right?: ReactNode;
  onPress?: () => void;
  label?: string;
}) {
  const { t } = useLocale();
  const name = personName(user, t('user.someone'));
  const body = (
    <>
      <Avatar uri={user.avatarUrl} name={name} id={user.id} size={40} />
      <View style={{ flex: 1 }}>
        <T variant="rowTitle" numberOfLines={1}>
          {name}
        </T>
        {subtitle ? (
          <T variant="meta" color={colors.text2} numberOfLines={1}>
            {subtitle}
          </T>
        ) : user.username && user.displayName ? (
          <T variant="meta" color={colors.text2} numberOfLines={1}>
            @{user.username}
          </T>
        ) : null}
      </View>
      {right}
    </>
  );
  const style = {
    minHeight: 64,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingHorizontal: layout.gutter,
  };
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? (subtitle ? `${name}, ${subtitle}` : name)}
      onPress={onPress}
      style={({ pressed }) => [style, { backgroundColor: pressed ? colors.raised : 'transparent' }]}
    >
      {body}
    </Pressable>
  );
}

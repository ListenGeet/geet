import type { ReactNode } from 'react';
import { Image, View } from 'react-native';
import { cdnAsset } from '@/shared/cdn';
import { colors } from '@/theme';
import { Equalizer } from './Equalizer';
import { T } from './Text';

/**
 * Illustrations come from the CDN (`apps/cdn-assets`), like the web app. The offline illustration is
 * bundled in the app because it is shown exactly when the CDN cannot be reached.
 */
const art = {
  error: { uri: cdnAsset('/illustrations/mobile/error.png') },
  offline: require('../../assets/illustrations/offline.png'),
  'no-results': { uri: cdnAsset('/illustrations/mobile/no-results.png') },
  'no-downloads': { uri: cdnAsset('/illustrations/mobile/no-downloads.png') },
} as const;

/**
 * Doc 03/10 template: illustration 240 wide (or the 48 px equalizer when a state has no
 * illustration), title Outfit 700 20, one sentence in text-2, one button. 48 px top padding.
 */
export function EmptyState({
  title,
  sentence,
  image,
  action,
}: {
  title: string;
  sentence?: string;
  image?: keyof typeof art;
  action?: ReactNode;
}) {
  return (
    <View style={{ alignItems: 'center', paddingTop: 48, paddingHorizontal: 32, gap: 12 }}>
      {image ? (
        <Image
          source={art[image]}
          accessibilityElementsHidden
          style={{ width: 240, height: 240 }}
          resizeMode="contain"
        />
      ) : (
        <Equalizer size={48} />
      )}
      <T variant="h2" style={{ textAlign: 'center' }}>
        {title}
      </T>
      {sentence ? (
        <T variant="body" color={colors.text2} style={{ textAlign: 'center' }}>
          {sentence}
        </T>
      ) : null}
      {action ? <View style={{ marginTop: 8 }}>{action}</View> : null}
    </View>
  );
}

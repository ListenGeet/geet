import type { ReactNode } from 'react';
import { View } from 'react-native';
import { layout } from '@/theme';
import { T } from './Text';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 24 }}>
      <T
        variant="h2"
        accessibilityRole="header"
        style={{ paddingHorizontal: layout.gutter, marginBottom: 12 }}
      >
        {title}
      </T>
      {children}
    </View>
  );
}

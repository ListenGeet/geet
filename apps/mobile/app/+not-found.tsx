import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { colors } from '@/theme';

/** Doc 10: 404 is the equalizer, "That page isn't on Geet", and a Search button. */
export default function NotFound() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center' }}>
      <EmptyState
        title="That page isn't on Geet"
        action={<Button label="Search" onPress={() => router.replace('/search')} />}
      />
    </View>
  );
}

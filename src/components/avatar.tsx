import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AvatarProps = {
  displayName: string;
  avatarUrl?: string | null;
  size?: number;
};

export function Avatar({ displayName, avatarUrl, size = 40 }: AvatarProps) {
  const theme = useTheme();
  const initial = displayName.trim().charAt(0).toUpperCase() || '?';

  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, backgroundColor: theme.primaryMuted },
      ]}
    >
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={styles.image} />
      ) : (
        <ThemedText type="smallBold" themeColor="primary" style={{ fontSize: size / 2.5 }}>
          {initial}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
});

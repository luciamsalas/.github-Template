import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const DEFAULT_EMOJIS = [
  '🎉',
  '🏕️',
  '🏖️',
  '🥾',
  '🎿',
  '🚴',
  '⚽',
  '🎸',
  '🍻',
  '🍕',
  '🎲',
  '🎮',
  '🎬',
  '📚',
  '✈️',
  '🚗',
  '⛰️',
  '🌊',
  '🔥',
  '🎂',
];

type EmojiPickerProps = {
  value: string;
  onChange: (emoji: string) => void;
  emojis?: string[];
};

export function EmojiPicker({ value, onChange, emojis = DEFAULT_EMOJIS }: EmojiPickerProps) {
  const theme = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {emojis.map((emoji) => (
        <Pressable
          key={emoji}
          accessibilityRole="button"
          onPress={() => onChange(emoji)}
          style={[
            styles.item,
            { backgroundColor: value === emoji ? theme.primaryMuted : theme.backgroundElement },
            value === emoji && { borderColor: theme.primary, borderWidth: 2 },
          ]}
        >
          <Text style={styles.emoji}>{emoji}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.two, paddingVertical: Spacing.two },
  item: {
    width: 52,
    height: 52,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 26 },
});

import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import type { EventStatus } from '@/lib/database.types';

const statusStyles: Record<EventStatus, { bg: ThemeColor; fg: ThemeColor; label: string }> = {
  proposed: { bg: 'warningMuted', fg: 'warning', label: 'events.statusProposed' },
  confirmed: { bg: 'successMuted', fg: 'success', label: 'events.statusConfirmed' },
  cancelled: { bg: 'dangerMuted', fg: 'danger', label: 'events.statusCancelled' },
  undecided: { bg: 'backgroundSelected', fg: 'textSecondary', label: 'events.statusUndecided' },
} as const;

export function StatusBadge({ status }: { status: EventStatus }) {
  const theme = useTheme();
  const { bg, fg, label } = statusStyles[status];

  return (
    <View style={[styles.badge, { backgroundColor: theme[bg] }]}>
      <ThemedText type="smallBold" style={{ color: theme[fg] }}>
        {t(label as Parameters<typeof t>[0])}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    alignSelf: 'flex-start',
  },
});

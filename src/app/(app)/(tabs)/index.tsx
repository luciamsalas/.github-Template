import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';

// Placeholder — the real groups list arrives with M2.
export default function GroupsScreen() {
  return (
    <Screen scroll={false}>
      <View style={styles.empty}>
        <ThemedText type="default" themeColor="textSecondary" style={styles.emptyText}>
          {t('groups.empty')}
        </ThemedText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  emptyText: { textAlign: 'center' },
});

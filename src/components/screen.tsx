import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = PropsWithChildren<{
  /** Scrollable content (default) or a fixed layout. */
  scroll?: boolean;
  /** Extra padding at the top for screens without a header. */
  padTop?: boolean;
}>;

export function Screen({ children, scroll = true, padTop = false }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const content = (
    <View style={styles.content}>
      <View style={styles.inner}>{children}</View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {scroll ? (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: padTop ? insets.top + Spacing.four : Spacing.three },
            { paddingBottom: insets.bottom + Spacing.five },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {content}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.fixed,
            { paddingTop: padTop ? insets.top + Spacing.four : Spacing.three },
            { paddingBottom: insets.bottom + Spacing.three },
          ]}
        >
          {content}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: Spacing.three },
  fixed: { flex: 1, paddingHorizontal: Spacing.three },
  content: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
});

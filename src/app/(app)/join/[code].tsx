import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useJoinGroup } from '@/features/groups/use-groups';
import { t } from '@/i18n';

/** Deep-link target: someday://join/<code> joins the group automatically. */
export default function JoinByLinkScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const joinGroup = useJoinGroup();
  const [failed, setFailed] = useState(false);
  const attempted = useRef(false);

  useEffect(() => {
    if (!code || attempted.current) return;
    attempted.current = true;
    joinGroup
      .mutateAsync(code)
      .then((groupId) => {
        router.replace({ pathname: '/group/[id]', params: { id: groupId } });
      })
      .catch(() => setFailed(true));
  }, [code, joinGroup, router]);

  return (
    <Screen scroll={false}>
      <View style={styles.center}>
        {failed ? (
          <>
            <ThemedText style={styles.message}>{t('groups.joinInvalidCode')}</ThemedText>
            <Button title={t('common.ok')} variant="secondary" onPress={() => router.replace('/')} />
          </>
        ) : (
          <ThemedText themeColor="textSecondary">{t('common.loading')}</ThemedText>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  message: { textAlign: 'center' },
});

import { Link, useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useGroups } from '@/features/groups/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export default function GroupsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { data: groups, isLoading } = useGroups();

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.inner}>
        <FlatList
          data={groups ?? []}
          keyExtractor={(group) => group.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            isLoading ? null : (
              <View style={styles.empty}>
                <ThemedText themeColor="textSecondary" style={styles.emptyText}>
                  {t('groups.empty')}
                </ThemedText>
              </View>
            )
          }
          renderItem={({ item: group }) => {
            const memberCount = group.group_members[0]?.count ?? 0;
            return (
              <Card onPress={() => router.push({ pathname: '/group/[id]', params: { id: group.id } })}>
                <View style={styles.cardRow}>
                  <ThemedText style={styles.cardEmoji}>{group.emoji}</ThemedText>
                  <View style={styles.cardText}>
                    <ThemedText type="smallBold">{group.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {memberCount} {t('groups.members').toLowerCase()}
                    </ThemedText>
                  </View>
                </View>
              </Card>
            );
          }}
        />
        <View style={styles.footer}>
          <Button title={t('groups.create')} onPress={() => router.push('/group/new')} />
          <Link href="/join" style={styles.joinLink}>
            <ThemedText type="link" themeColor="primary">
              {t('groups.joinByCode')}
            </ThemedText>
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  list: { padding: Spacing.three, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { textAlign: 'center' },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  cardEmoji: { fontSize: 32 },
  cardText: { flex: 1, gap: Spacing.half },
  footer: { padding: Spacing.three, gap: Spacing.two },
  joinLink: { alignSelf: 'center' },
});

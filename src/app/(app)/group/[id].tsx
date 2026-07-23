import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useUserId } from '@/features/auth/auth-context';
import {
  useDeleteGroup,
  useGroup,
  useGroupMembers,
  useRemoveMember,
} from '@/features/groups/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const userId = useUserId();
  const { data: group } = useGroup(id);
  const { data: members } = useGroupMembers(id);
  const removeMember = useRemoveMember(id);
  const deleteGroup = useDeleteGroup();

  const isCreator = members?.some((m) => m.user_id === userId && m.role === 'creator') ?? false;

  const shareInvite = async () => {
    if (!group) return;
    const link = Linking.createURL(`join/${group.invite_code}`);
    await Share.share({ message: t('groups.inviteMessage', { name: group.name, link }) });
  };

  const copyCode = async () => {
    if (!group) return;
    await Clipboard.setStringAsync(group.invite_code);
  };

  const confirmRemove = (memberId: string, name: string) => {
    Alert.alert(t('groups.removeMember'), t('groups.removeMemberConfirm', { name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('groups.removeMember'),
        style: 'destructive',
        onPress: () => removeMember.mutate(memberId),
      },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert(t('groups.deleteGroup'), t('groups.deleteGroupConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteGroup.mutateAsync(id);
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: group ? `${group.emoji} ${group.name}` : '' }} />

      {/* Events land here with M3 */}

      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('groups.members')}
        </ThemedText>
        {(members ?? []).map((member) => (
          <Card key={member.user_id} style={styles.memberCard}>
            <View style={styles.memberRow}>
              <Avatar
                displayName={member.profiles.display_name}
                avatarUrl={member.profiles.avatar_url}
              />
              <View style={styles.memberText}>
                <ThemedText type="smallBold">
                  {member.profiles.display_name}
                  {member.user_id === userId ? ` (${t('groups.youTag')})` : ''}
                </ThemedText>
                {member.role === 'creator' ? (
                  <ThemedText type="small" themeColor="primary">
                    {t('groups.creatorTag')}
                  </ThemedText>
                ) : null}
              </View>
              {isCreator && member.role !== 'creator' ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => confirmRemove(member.user_id, member.profiles.display_name)}
                >
                  <ThemedText type="small" themeColor="danger">
                    {t('groups.removeMember')}
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          </Card>
        ))}
      </View>

      <View style={styles.section}>
        <Button title={t('groups.invite')} variant="secondary" onPress={shareInvite} />
        {group ? (
          <Pressable
            accessibilityRole="button"
            onPress={copyCode}
            style={[styles.codeBox, { backgroundColor: theme.backgroundElement }]}
          >
            <ThemedText type="small" themeColor="textSecondary">
              {t('groups.inviteCode')}
            </ThemedText>
            <ThemedText type="code">{group.invite_code}</ThemedText>
          </Pressable>
        ) : null}
      </View>

      {isCreator ? (
        <View style={styles.section}>
          <Button
            title={t('groups.deleteGroup')}
            variant="danger"
            onPress={confirmDelete}
            loading={deleteGroup.isPending}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: Spacing.four, gap: Spacing.two },
  memberCard: { marginBottom: 0 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  memberText: { flex: 1, gap: Spacing.half },
  codeBox: {
    borderRadius: Radius.medium,
    padding: Spacing.three,
    alignItems: 'center',
    gap: Spacing.one,
  },
});

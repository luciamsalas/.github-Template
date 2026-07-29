import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { StatusBadge } from '@/components/status-badge';
import { useUserId } from '@/features/auth/auth-context';
import { useGroupEvents } from '@/features/events/use-events';
import {
  useDeleteGroup,
  useGroup,
  useGroupMembers,
  useRemoveMember,
} from '@/features/groups/use-groups';
import { formatDateOption } from '@/lib/dates';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const userId = useUserId();
  const { data: group } = useGroup(id);
  const { data: members } = useGroupMembers(id);
  const { data: events } = useGroupEvents(id);
  const removeMember = useRemoveMember(id);
  const deleteGroup = useDeleteGroup();

  const isCreator = members?.some((m) => m.user_id === userId && m.role === 'creator') ?? false;

  const shareInvite = async () => {
    if (!group) return;
    const link = Linking.createURL(`join/${group.invite_code}`);
    const message = t('groups.inviteMessage', { name: group.name, link });
    if (Platform.OS === 'web') {
      await Clipboard.setStringAsync(message);
      Alert.alert(t('common.ok'), t('groups.inviteCopied'));
      return;
    }
    await Share.share({ message });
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

      <View style={styles.section}>
        <View style={styles.headerActions}>
          <View style={styles.headerButton}>
            <Button
              title={t('events.propose')}
              onPress={() => router.push({ pathname: '/group/[id]/new-event', params: { id } })}
            />
          </View>
          <View style={styles.headerButton}>
            <Button
              title={t('calendar.title')}
              variant="secondary"
              onPress={() => router.push({ pathname: '/group/[id]/calendar', params: { id } })}
            />
          </View>
        </View>
        {(events ?? [])
          .filter((event) => event.status !== 'cancelled')
          .map((event) => {
          const winning = event.decided_option_id
            ? event.event_date_options.find((option) => option.id === event.decided_option_id)
            : null;
          return (
            <Card
              key={event.id}
              onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
            >
              <View style={styles.eventRow}>
                <ThemedText style={styles.eventEmoji}>{event.emoji}</ThemedText>
                <View style={styles.eventText}>
                  <ThemedText type="smallBold">{event.title}</ThemedText>
                  {winning ? (
                    <ThemedText type="small" themeColor="success">
                      {formatDateOption(winning.start_date, winning.end_date)}
                    </ThemedText>
                  ) : null}
                </View>
                <StatusBadge status={event.status} />
              </View>
            </Card>
          );
        })}
      </View>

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
  headerActions: { flexDirection: 'row', gap: Spacing.two },
  headerButton: { flex: 1 },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  eventEmoji: { fontSize: 28 },
  eventText: { flex: 1, gap: Spacing.half },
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

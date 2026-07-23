import { Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { StatusBadge } from '@/components/status-badge';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useUserId } from '@/features/auth/auth-context';
import {
  icsEventFor,
  openGoogleCalendar,
  shareIcs,
} from '@/features/events/calendar-export';
import { useCancelEvent, useEvent } from '@/features/events/use-events';
import {
  countMembersDoneVoting,
  useCastVote,
  useEventRealtime,
  useEventVotes,
} from '@/features/events/use-votes';
import { useGroupMembers } from '@/features/groups/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { formatDateOption, formatDeadline } from '@/lib/dates';
import { eventDeepLink, whatsAppShareUrl } from '@/lib/share-links';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const userId = useUserId();
  const { data: event } = useEvent(id);
  const { data: votes } = useEventVotes(id);
  const { data: members } = useGroupMembers(event?.group_id ?? '');
  const castVote = useCastVote(id);
  const cancelEvent = useCancelEvent(id, event?.group_id);
  useEventRealtime(id);

  if (!event) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <ThemedText themeColor="textSecondary">{t('common.loading')}</ThemedText>
        </View>
      </Screen>
    );
  }

  const isOpen =
    event.status === 'proposed' &&
    (!event.voting_deadline || new Date(event.voting_deadline) > new Date());
  const canCancel =
    event.status === 'proposed' &&
    (event.created_by === userId ||
      members?.some((m) => m.user_id === userId && m.role === 'creator'));

  const optionIds = event.event_date_options.map((option) => option.id);
  const allVotes = votes ?? [];
  const doneCount = countMembersDoneVoting(allVotes, optionIds);
  const memberCount = members?.length ?? 0;

  const winningOption = event.decided_option_id
    ? event.event_date_options.find((option) => option.id === event.decided_option_id)
    : null;

  const shareOnWhatsApp = () => {
    if (!winningOption) return;
    const dates = formatDateOption(winningOption.start_date, winningOption.end_date);
    const message = t('export.whatsAppMessage', {
      emoji: event.emoji,
      title: event.title,
      dates,
      link: eventDeepLink(event.id),
    });
    Linking.openURL(whatsAppShareUrl(message));
  };

  const buildIcsEvent = () => {
    if (!winningOption) return null;
    return icsEventFor({
      eventId: event.id,
      title: event.title,
      description: event.description,
      startDate: winningOption.start_date,
      endDate: winningOption.end_date,
    });
  };

  const addToGoogle = () => {
    const ics = buildIcsEvent();
    if (ics) openGoogleCalendar(ics);
  };

  const addToIcs = async () => {
    const ics = buildIcsEvent();
    if (ics) await shareIcs(ics);
  };

  const confirmCancel = () => {
    Alert.alert(t('events.cancelEvent'), t('events.cancelEventConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('events.cancelEvent'),
        style: 'destructive',
        onPress: () => cancelEvent.mutate(),
      },
    ]);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: `${event.emoji} ${event.title}` }} />

      <View style={styles.header}>
        <StatusBadge status={event.status} />
        {event.description ? (
          <ThemedText themeColor="textSecondary">{event.description}</ThemedText>
        ) : null}
        {event.voting_deadline && event.status === 'proposed' ? (
          <ThemedText type="small" themeColor="warning">
            {t('events.deadlineLabel', { date: formatDeadline(event.voting_deadline) })}
          </ThemedText>
        ) : null}
      </View>

      {event.status === 'confirmed' && winningOption ? (
        <Card style={styles.confirmedCard}>
          <ThemedText type="smallBold" themeColor="success">
            {t('events.confirmedFor')}
          </ThemedText>
          <ThemedText type="subtitle">
            {formatDateOption(winningOption.start_date, winningOption.end_date)}
          </ThemedText>
          <View style={styles.confirmedActions}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('export.addToCalendar')}
            </ThemedText>
            <Button title={t('export.googleCalendar')} variant="secondary" onPress={addToGoogle} />
            <Button title={t('export.icsFile')} variant="secondary" onPress={addToIcs} />
            <Button
              title={t('export.shareWhatsApp')}
              variant="secondary"
              onPress={shareOnWhatsApp}
            />
          </View>
        </Card>
      ) : null}

      {event.status === 'undecided' ? (
        <Card>
          <ThemedText themeColor="textSecondary">{t('events.undecidedHint')}</ThemedText>
        </Card>
      ) : null}

      <View style={styles.section}>
        <View style={styles.progressRow}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {t('events.dateOptions')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('events.votedCount', { voted: doneCount, total: memberCount })}
          </ThemedText>
        </View>
        {isOpen ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t('voting.canVoteHint')} {t('voting.changeUntilDecided')}
          </ThemedText>
        ) : null}

        {event.event_date_options.map((option) => {
          const optionVotes = allVotes.filter((vote) => vote.option_id === option.id);
          const yesCount = optionVotes.filter((vote) => vote.value).length;
          const myVote = optionVotes.find((vote) => vote.user_id === userId)?.value;
          const isWinner = event.decided_option_id === option.id;

          return (
            <Card
              key={option.id}
              style={isWinner ? { borderColor: theme.success, borderWidth: 2 } : undefined}
            >
              <View style={styles.optionRow}>
                <View style={styles.optionInfo}>
                  <ThemedText type="smallBold">
                    {formatDateOption(option.start_date, option.end_date)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {yesCount === 1 ? t('voting.votesOne') : t('voting.votes', { count: yesCount })}
                  </ThemedText>
                </View>
                {isOpen ? (
                  <View style={styles.voteButtons}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => castVote.mutate({ optionId: option.id, value: true })}
                      style={[
                        styles.voteButton,
                        {
                          backgroundColor:
                            myVote === true ? theme.success : theme.backgroundElement,
                        },
                      ]}
                    >
                      <ThemedText
                        type="small"
                        style={{ color: myVote === true ? theme.textOnPrimary : theme.text }}
                      >
                        👍 {t('voting.yes')}
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => castVote.mutate({ optionId: option.id, value: false })}
                      style={[
                        styles.voteButton,
                        {
                          backgroundColor:
                            myVote === false ? theme.danger : theme.backgroundElement,
                        },
                      ]}
                    >
                      <ThemedText
                        type="small"
                        style={{ color: myVote === false ? theme.textOnPrimary : theme.text }}
                      >
                        👎 {t('voting.no')}
                      </ThemedText>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </Card>
          );
        })}
        {!isOpen && event.status === 'proposed' ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t('voting.closed')}
          </ThemedText>
        ) : null}
      </View>

      {canCancel ? (
        <Button
          title={t('events.cancelEvent')}
          variant="danger"
          onPress={confirmCancel}
          loading={cancelEvent.isPending}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { gap: Spacing.two, marginBottom: Spacing.three },
  confirmedCard: { gap: Spacing.one, marginBottom: Spacing.three },
  confirmedActions: { marginTop: Spacing.two, gap: Spacing.two },
  section: { gap: Spacing.two, marginBottom: Spacing.four },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionRow: { gap: Spacing.two },
  optionInfo: { gap: Spacing.half },
  voteButtons: { flexDirection: 'row', gap: Spacing.two },
  voteButton: {
    flex: 1,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
});

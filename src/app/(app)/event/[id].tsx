import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { StatusBadge } from '@/components/status-badge';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useUserId } from '@/features/auth/auth-context';
import {
  icsEventFor,
  openGoogleCalendar,
  shareIcs,
} from '@/features/events/calendar-export';
import {
  useAddComment,
  useDeleteComment,
  useEventComments,
  useUpdateComment,
} from '@/features/events/use-comments';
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
  const { data: comments } = useEventComments(id);
  const castVote = useCastVote(id);
  const addComment = useAddComment(id);
  const updateComment = useUpdateComment(id);
  const deleteComment = useDeleteComment(id);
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
          const myVoteRow = optionVotes.find((vote) => vote.user_id === userId);
          const myVote = myVoteRow?.value;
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
                  <VoteOption
                    option={option}
                    myVote={myVote}
                    myComment={myVoteRow?.comment ?? undefined}
                    onVote={(value, comment) =>
                      castVote.mutate({ optionId: option.id, value, comment })
                    }
                  />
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

      <EventComments
        comments={comments ?? []}
        userId={userId}
        isOpen={isOpen}
        onAdd={(content) => addComment.mutate(content)}
        onUpdate={(id, content) => updateComment.mutate({ id, content })}
        onDelete={(id) => deleteComment.mutate(id)}
        isAdding={addComment.isPending}
      />
    </Screen>
  );
}

function VoteOption({
  option,
  myVote,
  myComment,
  onVote,
}: {
  option: { id: string; start_date: string; end_date: string };
  myVote: boolean | undefined;
  myComment: string | undefined;
  onVote: (value: boolean, comment?: string) => void;
}) {
  const theme = useTheme();
  const [comment, setComment] = useState(myComment ?? '');
  const hasComment = comment.trim().length > 0;

  return (
    <View style={styles.voteOption}>
      <View style={styles.voteButtons}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onVote(true, hasComment ? comment : undefined)}
          style={[
            styles.voteButton,
            { backgroundColor: myVote === true ? theme.success : theme.backgroundElement },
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
          onPress={() => onVote(false, hasComment ? comment : undefined)}
          style={[
            styles.voteButton,
            { backgroundColor: myVote === false ? theme.danger : theme.backgroundElement },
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
      <TextField
        label={t('voting.addComment')}
        placeholder={t('voting.commentPlaceholder')}
        value={comment}
        onChangeText={setComment}
        multiline
        style={styles.voteCommentInput}
      />
    </View>
  );
}

function EventComments({
  comments,
  userId,
  isOpen,
  onAdd,
  onUpdate,
  onDelete,
  isAdding,
}: {
  comments: import('@/features/events/use-comments').EventComment[];
  userId: string;
  isOpen: boolean;
  onAdd: (content: string) => void;
  onUpdate: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  isAdding: boolean;
}) {
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft('');
  };

  const startEdit = (id: string, content: string) => {
    setEditingId(id);
    setEditDraft(content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft('');
  };

  const saveEdit = (id: string) => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    onUpdate(id, trimmed);
    setEditingId(null);
  };

  const confirmDelete = (id: string) => {
    Alert.alert(t('comments.delete'), t('common.delete'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => onDelete(id) },
    ]);
  };

  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('comments.title')}
      </ThemedText>

      {comments.length === 0 ? (
        <ThemedText themeColor="textSecondary">{t('comments.empty')}</ThemedText>
      ) : (
        comments.map((comment) => {
          const isMine = comment.user_id === userId;
          const isEdited = comment.updated_at !== comment.created_at;
          return (
            <Card key={comment.id}>
              <View style={styles.commentHeader}>
                <Avatar
                  displayName={comment.profiles.display_name}
                  avatarUrl={comment.profiles.avatar_url}
                  size={28}
                />
                <View style={styles.commentMeta}>
                  <ThemedText type="smallBold">{comment.profiles.display_name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatDeadline(comment.created_at)}
                    {isEdited ? ` · ${t('comments.edited')}` : ''}
                  </ThemedText>
                </View>
                {isMine && isOpen ? (
                  <View style={styles.commentActions}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => startEdit(comment.id, comment.content)}
                    >
                      <ThemedText type="small" themeColor="primary">
                        {t('comments.edit')}
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => confirmDelete(comment.id)}
                    >
                      <ThemedText type="small" themeColor="danger">
                        {t('comments.delete')}
                      </ThemedText>
                    </Pressable>
                  </View>
                ) : null}
              </View>
              {editingId === comment.id ? (
                <View style={styles.commentEdit}>
                  <TextField
                    value={editDraft}
                    onChangeText={setEditDraft}
                    multiline
                    style={styles.commentInput}
                  />
                  <View style={styles.commentEditButtons}>
                    <Button title={t('comments.save')} onPress={() => saveEdit(comment.id)} />
                    <Button
                      title={t('comments.cancel')}
                      variant="ghost"
                      onPress={cancelEdit}
                    />
                  </View>
                </View>
              ) : (
                <ThemedText>{comment.content}</ThemedText>
              )}
            </Card>
          );
        })
      )}

      {isOpen ? (
        <View style={styles.commentComposer}>
          <TextField
            placeholder={t('comments.placeholder')}
            value={draft}
            onChangeText={setDraft}
            multiline
            style={styles.commentInput}
          />
          <Button
            title={t('comments.add')}
            onPress={handleAdd}
            loading={isAdding}
            disabled={!draft.trim()}
          />
        </View>
      ) : null}
    </View>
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
  voteOption: { gap: Spacing.two, flex: 1 },
  voteButtons: { flexDirection: 'row', gap: Spacing.two },
  voteButton: {
    flex: 1,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
  voteCommentInput: { minHeight: 60, paddingTop: Spacing.two },
  commentHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.two },
  commentMeta: { flex: 1, gap: Spacing.half },
  commentActions: { flexDirection: 'row', gap: Spacing.two },
  commentInput: { minHeight: 64, paddingTop: Spacing.two },
  commentEdit: { gap: Spacing.two },
  commentEditButtons: { flexDirection: 'row', gap: Spacing.two },
  commentComposer: { gap: Spacing.two },
});

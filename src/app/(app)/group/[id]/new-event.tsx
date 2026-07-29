import { addDays, formatISO } from 'date-fns';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { EmojiPicker } from '@/components/emoji-picker';
import { MonthCalendar } from '@/components/month-calendar';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCreateEvent, type NewDateOption } from '@/features/events/use-events';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { formatDateOption, todayISO } from '@/lib/dates';

const MAX_OPTIONS = 5;
const MIN_OPTIONS = 2;

const DEADLINE_CHOICES = [
  { labelKey: 'events.deadlineNone', days: null },
  { labelKey: 'events.deadline3d', days: 3 },
  { labelKey: 'events.deadline1w', days: 7 },
  { labelKey: 'events.deadline2w', days: 14 },
] as const;

export default function NewEventScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const createEvent = useCreateEvent(groupId);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState('🏕️');
  const [options, setOptions] = useState<NewDateOption[]>([]);
  const [rangeMode, setRangeMode] = useState(false);
  const [pendingStart, setPendingStart] = useState<string | null>(null);
  const [deadlineDays, setDeadlineDays] = useState<number | null>(null);
  const [month, setMonth] = useState(new Date());

  const addOption = (option: NewDateOption) => {
    setOptions((current) => {
      if (current.length >= MAX_OPTIONS) return current;
      const exists = current.some(
        (o) => o.start_date === option.start_date && o.end_date === option.end_date,
      );
      return exists ? current : [...current, option];
    });
  };

  const onDayPress = (iso: string) => {
    if (options.length >= MAX_OPTIONS) return;
    if (!rangeMode) {
      addOption({ start_date: iso, end_date: iso });
      return;
    }
    if (!pendingStart || iso < pendingStart) {
      setPendingStart(iso);
      return;
    }
    addOption({ start_date: pendingStart, end_date: iso });
    setPendingStart(null);
  };

  const create = async () => {
    try {
      const deadline =
        deadlineDays === null ? null : formatISO(addDays(new Date(), deadlineDays));
      const event = await createEvent.mutateAsync({
        title: title.trim(),
        description: description.trim() || null,
        emoji,
        voting_deadline: deadline,
        options,
      });
      router.replace({ pathname: '/event/[id]', params: { id: event.id } });
    } catch {
      Alert.alert(t('common.error'));
    }
  };

  return (
    <Screen>
      <TextField
        label={t('events.title')}
        placeholder={t('events.titlePlaceholder')}
        value={title}
        onChangeText={setTitle}
        maxLength={80}
      />
      <TextField
        label={t('events.description')}
        value={description}
        onChangeText={setDescription}
        multiline
        style={styles.multiline}
      />

      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('events.emoji')}
        </ThemedText>
        <EmojiPicker value={emoji} onChange={setEmoji} />
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('events.dateOptions')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('events.dateOptionsHint')}
        </ThemedText>

        {options.map((option, index) => (
          <View
            key={`${option.start_date}-${option.end_date}-${index}`}
            style={[styles.optionChip, { backgroundColor: theme.primaryMuted }]}
          >
            <ThemedText type="smallBold" style={styles.optionLabel}>
              {formatDateOption(option.start_date, option.end_date)}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              hitSlop={Spacing.two}
              onPress={() => setOptions((current) => current.filter((_, i) => i !== index))}
            >
              <ThemedText type="smallBold" themeColor="danger">
                ✕
              </ThemedText>
            </Pressable>
          </View>
        ))}

        <View style={styles.modeRow}>
          {[false, true].map((mode) => (
            <Pressable
              key={String(mode)}
              accessibilityRole="button"
              onPress={() => {
                setRangeMode(mode);
                setPendingStart(null);
              }}
              style={[
                styles.modeButton,
                {
                  backgroundColor:
                    rangeMode === mode ? theme.primary : theme.backgroundElement,
                },
              ]}
            >
              <ThemedText
                type="small"
                style={{ color: rangeMode === mode ? theme.textOnPrimary : theme.text }}
              >
                {mode ? t('events.dateRange') : t('events.singleDay')}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {rangeMode && pendingStart ? (
          <ThemedText type="small" themeColor="primary">
            {t('events.startDate')}: {formatDateOption(pendingStart, pendingStart)}
          </ThemedText>
        ) : null}

        <MonthCalendar
          month={month}
          onMonthChange={setMonth}
          onDayPress={onDayPress}
          minDate={todayISO()}
          selectedStart={pendingStart}
          selectedEnd={pendingStart}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('events.deadline')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('events.deadlineHint')}
        </ThemedText>
        <View style={styles.modeRow}>
          {DEADLINE_CHOICES.map((choice) => (
            <Pressable
              key={choice.labelKey}
              accessibilityRole="button"
              onPress={() => setDeadlineDays(choice.days)}
              style={[
                styles.modeButton,
                {
                  backgroundColor:
                    deadlineDays === choice.days ? theme.primary : theme.backgroundElement,
                },
              ]}
            >
              <ThemedText
                type="small"
                style={{
                  color: deadlineDays === choice.days ? theme.textOnPrimary : theme.text,
                }}
              >
                {t(choice.labelKey)}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <Button
        title={t('events.create')}
        onPress={create}
        loading={createEvent.isPending}
        disabled={!title.trim() || options.length < MIN_OPTIONS}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  multiline: { minHeight: 80, paddingTop: Spacing.two },
  section: { marginBottom: Spacing.four, gap: Spacing.two },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  optionLabel: { flex: 1 },
  modeRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  modeButton: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});

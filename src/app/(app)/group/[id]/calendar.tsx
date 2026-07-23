import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { MonthCalendar, type CalendarMark } from '@/components/month-calendar';
import { Screen } from '@/components/screen';
import { StatusBadge } from '@/components/status-badge';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useGroupEvents, type EventWithOptions } from '@/features/events/use-events';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { enumerateDays, formatDateOption, isInMonth } from '@/lib/dates';

/** The dates an event occupies on the calendar. */
function eventDays(event: EventWithOptions): { days: string[]; mark: CalendarMark } {
  if (event.status === 'confirmed' && event.decided_option_id) {
    const winner = event.event_date_options.find((o) => o.id === event.decided_option_id);
    return {
      days: winner ? enumerateDays(winner.start_date, winner.end_date) : [],
      mark: { color: 'success' },
    };
  }
  // Proposed events show every candidate date as pending.
  const days = event.event_date_options.flatMap((o) => enumerateDays(o.start_date, o.end_date));
  return { days, mark: { color: 'warning' } };
}

export default function GroupCalendarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const { data: events } = useGroupEvents(id);
  const [month, setMonth] = useState(new Date());

  // Only proposed + confirmed events appear on the calendar.
  const visible = useMemo(
    () => (events ?? []).filter((e) => e.status === 'proposed' || e.status === 'confirmed'),
    [events],
  );

  const marks = useMemo(() => {
    const map: Record<string, CalendarMark[]> = {};
    for (const event of visible) {
      const { days, mark } = eventDays(event);
      for (const day of days) {
        (map[day] ??= []).push(mark);
      }
    }
    return map;
  }, [visible]);

  const monthEvents = useMemo(
    () =>
      visible.filter((event) => eventDays(event).days.some((day) => isInMonth(day, month))),
    [visible, month],
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: t('calendar.title') }} />

      <MonthCalendar month={month} onMonthChange={setMonth} marks={marks} />

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.warning }]} />
          <ThemedText type="small" themeColor="textSecondary">
            {t('calendar.pending')}
          </ThemedText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.success }]} />
          <ThemedText type="small" themeColor="textSecondary">
            {t('calendar.confirmed')}
          </ThemedText>
        </View>
      </View>

      <View style={styles.list}>
        {monthEvents.length === 0 ? (
          <ThemedText themeColor="textSecondary" style={styles.empty}>
            {t('calendar.empty')}
          </ThemedText>
        ) : (
          monthEvents.map((event) => {
            const winner =
              event.status === 'confirmed' && event.decided_option_id
                ? event.event_date_options.find((o) => o.id === event.decided_option_id)
                : null;
            const label = winner
              ? formatDateOption(winner.start_date, winner.end_date)
              : event.event_date_options
                  .map((o) => formatDateOption(o.start_date, o.end_date))
                  .join(' · ');
            return (
              <Card
                key={event.id}
                onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
              >
                <View style={styles.eventRow}>
                  <ThemedText style={styles.emoji}>{event.emoji}</ThemedText>
                  <View style={styles.eventText}>
                    <ThemedText type="smallBold">{event.title}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {label}
                    </ThemedText>
                  </View>
                  <StatusBadge status={event.status} />
                </View>
              </Card>
            );
          })
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    gap: Spacing.four,
    justifyContent: 'center',
    marginVertical: Spacing.three,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  dot: { width: 8, height: 8, borderRadius: 4 },
  list: { gap: Spacing.two },
  empty: { textAlign: 'center', marginTop: Spacing.four },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  emoji: { fontSize: 26 },
  eventText: { flex: 1, gap: Spacing.half },
});

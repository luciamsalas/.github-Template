import {
  addDays,
  addMonths,
  format,
  isSameDay,
  isSameMonth,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CalendarMark = { color: ThemeColor };

type MonthCalendarProps = {
  /** Any date inside the displayed month. */
  month: Date;
  onMonthChange: (month: Date) => void;
  onDayPress?: (isoDate: string) => void;
  /** Inclusive highlighted range (both ISO dates). */
  selectedStart?: string | null;
  selectedEnd?: string | null;
  /** Dots per ISO date (e.g. events on the group calendar). */
  marks?: Record<string, CalendarMark[]>;
  /** Days before this ISO date are disabled. */
  minDate?: string;
};

const WEEKS_SHOWN = 6;

export function MonthCalendar({
  month,
  onMonthChange,
  onDayPress,
  selectedStart,
  selectedEnd,
  marks,
  minDate,
}: MonthCalendarProps) {
  const theme = useTheme();
  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const rangeStart = selectedStart ? parseISO(selectedStart) : null;
  const rangeEnd = selectedEnd ? parseISO(selectedEnd) : rangeStart;
  const min = minDate ? parseISO(minDate) : null;

  const weekdayLabels = Array.from({ length: 7 }, (_, i) =>
    format(addDays(gridStart, i), 'EEEEE', { locale: es }).toUpperCase(),
  );

  return (
    <View>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          hitSlop={Spacing.two}
          onPress={() => onMonthChange(addMonths(month, -1))}
        >
          <ThemedText type="subtitle" themeColor="primary" style={styles.arrow}>
            ‹
          </ThemedText>
        </Pressable>
        <ThemedText type="smallBold" style={styles.monthLabel}>
          {format(month, 'LLLL yyyy', { locale: es })}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          hitSlop={Spacing.two}
          onPress={() => onMonthChange(addMonths(month, 1))}
        >
          <ThemedText type="subtitle" themeColor="primary" style={styles.arrow}>
            ›
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.week}>
        {weekdayLabels.map((label, i) => (
          <View key={i} style={styles.cell}>
            <ThemedText type="small" themeColor="textSecondary">
              {label}
            </ThemedText>
          </View>
        ))}
      </View>

      {Array.from({ length: WEEKS_SHOWN }, (_, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {Array.from({ length: 7 }, (_, dayIndex) => {
            const day = addDays(gridStart, weekIndex * 7 + dayIndex);
            const iso = format(day, 'yyyy-MM-dd');
            const inMonth = isSameMonth(day, month);
            const disabled = !onDayPress || (min !== null && day < min);
            const inRange =
              rangeStart && rangeEnd
                ? isWithinInterval(day, { start: rangeStart, end: rangeEnd })
                : false;
            const isEdge =
              (rangeStart && isSameDay(day, rangeStart)) ||
              (rangeEnd && isSameDay(day, rangeEnd));
            const dayMarks = marks?.[iso] ?? [];

            return (
              <Pressable
                key={dayIndex}
                accessibilityRole="button"
                disabled={disabled}
                onPress={() => onDayPress?.(iso)}
                style={[
                  styles.cell,
                  styles.dayCell,
                  inRange && { backgroundColor: theme.primaryMuted },
                  isEdge && { backgroundColor: theme.primary },
                ]}
              >
                <ThemedText
                  type="small"
                  style={[
                    !inMonth && { opacity: 0.35 },
                    disabled && { opacity: 0.2 },
                    isEdge ? { color: theme.textOnPrimary, fontWeight: '700' } : null,
                  ]}
                >
                  {format(day, 'd')}
                </ThemedText>
                <View style={styles.markRow}>
                  {dayMarks.slice(0, 3).map((mark, i) => (
                    <View
                      key={i}
                      style={[styles.dot, { backgroundColor: theme[mark.color] }]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  monthLabel: { textTransform: 'capitalize' },
  arrow: { lineHeight: 36 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: Spacing.one },
  dayCell: {
    borderRadius: Radius.small,
    minHeight: 44,
    justifyContent: 'center',
  },
  markRow: { flexDirection: 'row', gap: 2, height: 6, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});

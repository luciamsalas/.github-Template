import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

/** Today as a YYYY-MM-DD string (local time). */
export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/** '2026-08-14' → '14 ago 2026' */
export function formatDay(isoDate: string): string {
  return format(parseISO(isoDate), 'd MMM yyyy', { locale: es });
}

/**
 * Human label for a date option: single day ('14 ago 2026') or a range
 * ('14 – 16 ago 2026', '30 ago – 2 sept 2026').
 */
export function formatDateOption(startDate: string, endDate: string): string {
  if (startDate === endDate) return formatDay(startDate);
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const sameMonth =
    start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth();
  if (sameMonth) {
    return `${format(start, 'd', { locale: es })} – ${format(end, 'd MMM yyyy', { locale: es })}`;
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  if (sameYear) {
    return `${format(start, 'd MMM', { locale: es })} – ${format(end, 'd MMM yyyy', { locale: es })}`;
  }
  return `${formatDay(startDate)} – ${formatDay(endDate)}`;
}

/** '2026-08-14T18:00:00Z' → '14 ago 2026' (deadline display). */
export function formatDeadline(isoTimestamp: string): string {
  return format(new Date(isoTimestamp), "d MMM yyyy, HH:mm'h'", { locale: es });
}

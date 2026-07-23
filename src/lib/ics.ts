/**
 * Minimal iCalendar (.ics) builder — pure, unit-tested. Confirmed events are
 * all-day VEVENTs. Per RFC 5545 an all-day event's DTEND is exclusive, so a
 * single day 2026-08-14 has DTEND 2026-08-15, and a range 14→16 has DTEND
 * 2026-08-17.
 */

export interface IcsEvent {
  uid: string;
  title: string;
  description?: string;
  /** Inclusive 'YYYY-MM-DD'. */
  startDate: string;
  /** Inclusive 'YYYY-MM-DD' (same as startDate for a single day). */
  endDate: string;
  /** Stable creation timestamp; defaults to now. Injectable for tests. */
  createdAt?: Date;
}

/** 'YYYY-MM-DD' → 'YYYYMMDD'. */
function toIcsDate(iso: string): string {
  return iso.replace(/-/g, '');
}

/** Add n days to a 'YYYY-MM-DD' date, returning 'YYYYMMDD' (UTC-safe). */
function addDaysIcs(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/** Escape text per RFC 5545 (commas, semicolons, backslashes, newlines). */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toIcsTimestamp(date: Date): string {
  return `${date.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
}

export function buildIcs(event: IcsEvent): string {
  const dtStamp = toIcsTimestamp(event.createdAt ?? new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Someday//ES//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${toIcsDate(event.startDate)}`,
    `DTEND;VALUE=DATE:${addDaysIcs(event.endDate, 1)}`,
    `SUMMARY:${escapeText(event.title)}`,
  ];
  if (event.description) {
    lines.push(`DESCRIPTION:${escapeText(event.description)}`);
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Google Calendar "create event" template link. All-day events use
 * YYYYMMDD/YYYYMMDD with an exclusive end date, matching the .ics semantics.
 */
export function googleCalendarUrl(event: IcsEvent): string {
  const dates = `${toIcsDate(event.startDate)}/${addDaysIcs(event.endDate, 1)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates,
  });
  if (event.description) params.set('details', event.description);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

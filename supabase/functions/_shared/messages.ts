// Spanish notification copy for the backend. Kept in sync with
// src/i18n/es.ts (notifications.*). The app UI uses i18n; Edge Functions
// can't import it (different runtime), so the templates live here too.

const MONTHS_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sept',
  'oct',
  'nov',
  'dic',
];

/** 'YYYY-MM-DD' → e.g. '14 ago'. */
function shortDay(iso: string): string {
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS_ES[month - 1]}`;
}

/** Compact date-option label: '14 ago' or '14–16 ago'. */
export function formatOptionShort(startDate: string, endDate: string): string {
  if (startDate === endDate) return shortDay(startDate);
  const [, startMonth] = startDate.split('-').map(Number);
  const [, endMonth, endDay] = endDate.split('-').map(Number);
  if (startMonth === endMonth) {
    const startDay = Number(startDate.split('-')[2]);
    return `${startDay}–${endDay} ${MONTHS_ES[endMonth - 1]}`;
  }
  return `${shortDay(startDate)} – ${shortDay(endDate)}`;
}

export const messages = {
  newEvent: (group: string, emoji: string, title: string) => ({
    title: `Nuevo plan en ${group}`,
    body: `${emoji} ${title} — ¡vota tus fechas!`,
  }),
  reminder: (title: string) => ({
    title: '¿Nos dices cuándo puedes?',
    body: `Aún no has votado en "${title}".`,
  }),
  confirmed: (emoji: string, title: string, dates: string) => ({
    title: '¡Plan confirmado! 🎉',
    body: `${emoji} ${title}: ${dates}`,
  }),
  undecided: (title: string) => ({
    title: `Sin fecha para "${title}" 😕`,
    body: 'Ninguna fecha encajó. Proponed nuevas opciones.',
  }),
};

import { File, Paths } from 'expo-file-system';
import { Linking, Platform } from 'react-native';
import * as Sharing from 'expo-sharing';

import { buildIcs, googleCalendarUrl, type IcsEvent } from '@/lib/ics';

/** Build the IcsEvent for a confirmed event's winning date option. */
export function icsEventFor(input: {
  eventId: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
}): IcsEvent {
  return {
    uid: `${input.eventId}@someday.app`,
    title: input.title,
    description: input.description ?? undefined,
    startDate: input.startDate,
    endDate: input.endDate,
  };
}

/** Open Google Calendar's "create event" template in the browser/app. */
export function openGoogleCalendar(event: IcsEvent): Promise<void> {
  return Linking.openURL(googleCalendarUrl(event));
}

/**
 * Write an .ics file and hand it to the OS share sheet so the user can add it
 * to Apple Calendar, Outlook, etc. On web, download it instead.
 */
export async function shareIcs(event: IcsEvent): Promise<void> {
  const contents = buildIcs(event);

  if (Platform.OS === 'web') {
    const blob = new Blob([contents], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${event.title}.ics`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, `${event.uid.replace(/[^a-z0-9]/gi, '_')}.ics`);
  file.write(contents);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/calendar',
      UTI: 'com.apple.ical.ics',
      dialogTitle: event.title,
    });
  }
}

import * as Linking from 'expo-linking';

/** wa.me link that opens WhatsApp with a pre-filled message (no API, just a URL). */
export function whatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/** Deep link into the app for a specific event. */
export function eventDeepLink(eventId: string): string {
  return Linking.createURL(`event/${eventId}`);
}

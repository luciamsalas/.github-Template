// Minimal Expo push client. Sends messages to the Expo push service in chunks.
// https://docs.expo.dev/push-notifications/sending-notifications/

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const CHUNK_SIZE = 100;

export interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: 'default';
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Returns the Expo push tokens that the service reported as invalid ("DeviceNotRegistered"). */
export async function sendExpoPush(messages: ExpoPushMessage[]): Promise<string[]> {
  const invalidTokens: string[] = [];

  for (const batch of chunk(messages, CHUNK_SIZE)) {
    if (batch.length === 0) continue;
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(batch.map((m) => ({ sound: 'default', ...m }))),
    });

    if (!response.ok) {
      console.error('Expo push failed', response.status, await response.text());
      continue;
    }

    const payload = (await response.json()) as {
      data?: { status: string; details?: { error?: string } }[];
    };
    payload.data?.forEach((ticket, index) => {
      if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
        invalidTokens.push(batch[index].to);
      }
    });
  }

  return invalidTokens;
}

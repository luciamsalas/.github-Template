import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { useSession } from '@/features/auth/auth-context';
import { supabase } from '@/lib/supabase';

function configureNotificationHandler(): void {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function registerForPush(userId: string): Promise<void> {
  if (Platform.OS === 'web') return; // web push token flow is handled differently
  if (!Device.isDevice) return; // push tokens require a physical device

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') return;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;

  await supabase
    .from('push_tokens')
    .upsert(
      { expo_token: token, platform: Platform.OS },
      { onConflict: 'user_id,expo_token' },
    );
}

/**
 * Registers the device for push once signed in and routes notification taps
 * to the relevant event. Mounted once near the app root.
 */
export function usePushRegistration() {
  const { session } = useSession();
  const router = useRouter();
  const registered = useRef<string | null>(null);

  useEffect(() => {
    configureNotificationHandler();
  }, []);

  useEffect(() => {
    const userId = session?.user.id;
    if (!userId || registered.current === userId) return;
    registered.current = userId;
    registerForPush(userId).catch((error) => {
      console.warn('Push registration failed', error);
    });
  }, [session?.user.id]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const openFromData = (data: Record<string, unknown> | undefined) => {
      const eventId = data?.eventId;
      if (typeof eventId === 'string') {
        router.push({ pathname: '/event/[id]', params: { id: eventId } });
      }
    };

    // Cold start from a tapped notification.
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) openFromData(response.notification.request.content.data);
    });

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      openFromData(response.notification.request.content.data);
    });
    return () => subscription.remove();
  }, [router]);
}

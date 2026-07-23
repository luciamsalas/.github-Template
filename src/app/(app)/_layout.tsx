import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/features/auth/auth-context';
import { usePushRegistration } from '@/features/notifications/use-push-registration';
import { t } from '@/i18n';

export default function AppLayout() {
  const { session, loading } = useSession();
  usePushRegistration();

  if (loading) return null;
  if (!session) return <Redirect href="/sign-in" />;

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="group/new" options={{ title: t('groups.create'), presentation: 'modal' }} />
      <Stack.Screen name="group/[id]/index" options={{ title: '' }} />
      <Stack.Screen name="group/[id]/calendar" options={{ title: t('calendar.title') }} />
      <Stack.Screen
        name="group/[id]/new-event"
        options={{ title: t('events.propose'), presentation: 'modal' }}
      />
      <Stack.Screen name="event/[id]" options={{ title: '' }} />
      <Stack.Screen name="join/index" options={{ title: t('groups.joinTitle'), presentation: 'modal' }} />
      <Stack.Screen name="join/[code]" options={{ title: t('groups.joinTitle') }} />
    </Stack>
  );
}

import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/features/auth/auth-context';

export default function AuthLayout() {
  const { session, loading } = useSession();

  if (loading) return null;
  if (session) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}

import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useSession, useUserId } from '@/features/auth/auth-context';
import { useProfile, useUpdateProfile } from '@/features/auth/use-profile';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { base64ToBytes } from '@/lib/base64';
import { supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { session } = useSession();

  if (!session) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <ThemedText themeColor="textSecondary" style={styles.errorText}>
            {t('auth.signInRequired')}
          </ThemedText>
          <View style={styles.errorButton}>
            <Button title={t('auth.signIn')} onPress={() => router.replace('/sign-in')} />
          </View>
        </View>
      </Screen>
    );
  }

  return <AuthenticatedProfile theme={theme} />;
}

function AuthenticatedProfile({
  theme,
}: {
  theme: ReturnType<typeof useTheme>;
}) {
  const userId = useUserId();
  const { data: profile, isLoading, error } = useProfile();
  const updateProfile = useUpdateProfile();
  const [displayName, setDisplayName] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (profile) setDisplayName(profile.display_name);
  }, [profile]);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });
    const asset = result.assets?.[0];
    if (result.canceled || !asset?.base64) return;

    setUploading(true);
    try {
      const path = `${userId}/avatar.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, base64ToBytes(asset.base64), {
          contentType: asset.mimeType ?? 'image/jpeg',
          upsert: true,
        });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      // Cache-bust so the new image shows immediately.
      await updateProfile.mutateAsync({ avatar_url: `${data.publicUrl}?v=${Date.now()}` });
    } catch {
      Alert.alert(t('common.error'));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    try {
      await updateProfile.mutateAsync({ display_name: displayName.trim() });
      Alert.alert(t('profile.saved'));
    } catch {
      Alert.alert(t('common.error'));
    }
  };

  if (isLoading) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <ThemedText themeColor="textSecondary">{t('common.loading')}</ThemedText>
        </View>
      </Screen>
    );
  }

  if (error || !profile) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <ThemedText themeColor="danger" style={styles.errorText}>
            {error instanceof Error ? error.message : t('common.error')}
          </ThemedText>
          <View style={styles.errorButton}>
            <SignOutButton />
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.avatarBlock}>
        <Pressable
          accessibilityRole="button"
          onPress={pickAvatar}
          disabled={uploading}
          style={[styles.avatar, { backgroundColor: theme.primaryMuted }]}
        >
          {profile.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
          ) : (
            <ThemedText type="title">🙂</ThemedText>
          )}
        </Pressable>
        <ThemedText type="link" themeColor="primary" onPress={pickAvatar}>
          {uploading ? t('common.loading') : t('profile.changeAvatar')}
        </ThemedText>
      </View>

      <TextField label={t('profile.displayName')} value={displayName} onChangeText={setDisplayName} />
      <Button
        title={t('common.save')}
        onPress={save}
        loading={updateProfile.isPending}
        disabled={!displayName.trim()}
      />

      <View style={styles.footer}>
        <SignOutButton />
      </View>
    </Screen>
  );
}

function SignOutButton() {
  const router = useRouter();

  const performSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore errors from stale sessions; clear storage manually below.
    }

    if (Platform.OS === 'web') {
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = '/sign-in';
    } else {
      router.replace('/sign-in');
    }
  };

  const handlePress = () => {
    Alert.alert(t('auth.signOutConfirm'), t('auth.signOutConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('auth.signOut'),
        style: 'destructive',
        onPress: performSignOut,
      },
    ]);
  };

  return <Button title={t('auth.signOut')} variant="danger" onPress={handlePress} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  errorText: { textAlign: 'center', marginBottom: Spacing.three },
  errorButton: { width: '100%', maxWidth: 280 },
  avatarBlock: { alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.four },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  footer: { marginTop: Spacing.five },
});

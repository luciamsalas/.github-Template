import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setLoading(true);
    setError(null);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (authError) {
      setError(
        authError.message.includes('Invalid login credentials')
          ? t('auth.errorInvalidCredentials')
          : t('auth.errorGeneric'),
      );
    }
    // On success the AuthProvider session change redirects automatically.
  };

  return (
    <Screen padTop>
      <View style={styles.hero}>
        <ThemedText type="title">{t('auth.welcomeTitle')}</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          {t('auth.welcomeSubtitle')}
        </ThemedText>
      </View>

      <TextField
        label={t('auth.email')}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextField
        label={t('auth.password')}
        secureTextEntry
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
        error={error}
      />

      <Button
        title={t('auth.signIn')}
        onPress={signIn}
        loading={loading}
        disabled={!email.trim() || !password}
      />

      <View style={styles.links}>
        <Link href="/magic-link">
          <ThemedText type="link" themeColor="primary">
            {t('auth.magicLink')}
          </ThemedText>
        </Link>
        <Link href="/sign-up">
          <ThemedText type="link" themeColor="textSecondary">
            {t('auth.noAccount')}
          </ThemedText>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginBottom: Spacing.five, gap: Spacing.two },
  subtitle: { marginBottom: Spacing.two },
  links: { marginTop: Spacing.four, gap: Spacing.two, alignItems: 'center' },
});

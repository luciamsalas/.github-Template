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

export default function SignUpScreen() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const signUp = async () => {
    setLoading(true);
    setError(null);
    const { data, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        // The database trigger copies this into public.profiles.display_name.
        data: { display_name: displayName.trim() },
      },
    });
    setLoading(false);
    if (authError) {
      if (authError.message.includes('already registered')) {
        setError(t('auth.errorEmailInUse'));
      } else if (authError.message.toLowerCase().includes('password')) {
        setError(t('auth.errorWeakPassword'));
      } else {
        setError(t('auth.errorGeneric'));
      }
      return;
    }
    // With email confirmation enabled there is no session yet — tell the user
    // to check their inbox. Otherwise AuthProvider redirects automatically.
    if (!data.session) {
      setEmailSent(true);
    }
  };

  if (emailSent) {
    return (
      <Screen padTop>
        <ThemedText type="subtitle">{t('auth.confirmEmailSent')}</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen padTop>
      <View style={styles.hero}>
        <ThemedText type="subtitle">{t('auth.signUp')}</ThemedText>
      </View>

      <TextField label={t('auth.displayName')} value={displayName} onChangeText={setDisplayName} />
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
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        error={error}
      />

      <Button
        title={t('auth.signUp')}
        onPress={signUp}
        loading={loading}
        disabled={!displayName.trim() || !email.trim() || password.length < 6}
      />

      <View style={styles.links}>
        <Link href="/sign-in">
          <ThemedText type="link" themeColor="textSecondary">
            {t('auth.haveAccount')}
          </ThemedText>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginBottom: Spacing.four },
  links: { marginTop: Spacing.four, alignItems: 'center' },
});

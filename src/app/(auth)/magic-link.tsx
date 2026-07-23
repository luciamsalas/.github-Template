import * as Linking from 'expo-linking';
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

export default function MagicLinkScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const sendLink = async () => {
    setLoading(true);
    setError(null);
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        // Back into the app; AuthProvider turns the link into a session.
        emailRedirectTo: Linking.createURL('auth-callback'),
      },
    });
    setLoading(false);
    if (authError) {
      setError(t('auth.errorGeneric'));
      return;
    }
    setSent(true);
  };

  return (
    <Screen padTop>
      <View style={styles.hero}>
        <ThemedText type="subtitle">{t('auth.magicLink')}</ThemedText>
        <ThemedText themeColor="textSecondary">{t('auth.magicLinkHint')}</ThemedText>
      </View>

      {sent ? (
        <ThemedText type="subtitle">{t('auth.magicLinkSent')}</ThemedText>
      ) : (
        <>
          <TextField
            label={t('auth.email')}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            error={error}
          />
          <Button
            title={t('auth.magicLink')}
            onPress={sendLink}
            loading={loading}
            disabled={!email.trim()}
          />
        </>
      )}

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
  hero: { marginBottom: Spacing.four, gap: Spacing.two },
  links: { marginTop: Spacing.four, alignItems: 'center' },
});

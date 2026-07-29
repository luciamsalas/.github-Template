import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { EmojiPicker } from '@/components/emoji-picker';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useCreateGroup } from '@/features/groups/use-groups';
import { t } from '@/i18n';

export default function NewGroupScreen() {
  const router = useRouter();
  const createGroup = useCreateGroup();
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎉');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const create = async () => {
    setErrorMessage(null);
    try {
      const group = await createGroup.mutateAsync({ name: name.trim(), emoji });
      router.replace({ pathname: '/group/[id]', params: { id: group.id } });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : typeof error === 'object' && error && 'message' in error
            ? String((error as { message: unknown }).message)
            : t('common.error');
      setErrorMessage(message);
      Alert.alert(t('common.error'), message);
    }
  };

  return (
    <Screen>
      <TextField
        label={t('groups.name')}
        placeholder={t('groups.namePlaceholder')}
        value={name}
        onChangeText={setName}
        maxLength={60}
      />
      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('events.emoji')}
        </ThemedText>
        <EmojiPicker value={emoji} onChange={setEmoji} />
      </View>
      <Button
        title={t('groups.create')}
        onPress={create}
        loading={createGroup.isPending}
        disabled={!name.trim()}
      />
      {errorMessage ? (
        <ThemedText style={styles.error} themeColor="danger" type="small">
          {errorMessage}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: Spacing.three, gap: Spacing.one },
  error: { marginTop: Spacing.two },
});

import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { t } from '@/i18n';
import { useJoinGroup } from '@/features/groups/use-groups';

export default function JoinByCodeScreen() {
  const router = useRouter();
  const joinGroup = useJoinGroup();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const join = async () => {
    setError(null);
    try {
      const groupId = await joinGroup.mutateAsync(code);
      router.replace({ pathname: '/group/[id]', params: { id: groupId } });
    } catch {
      setError(t('groups.joinInvalidCode'));
    }
  };

  return (
    <Screen>
      <TextField
        label={t('groups.inviteCode')}
        placeholder={t('groups.joinCodePlaceholder')}
        autoCapitalize="none"
        autoCorrect={false}
        value={code}
        onChangeText={setCode}
        error={error}
      />
      <Button
        title={t('groups.join')}
        onPress={join}
        loading={joinGroup.isPending}
        disabled={!code.trim()}
      />
    </Screen>
  );
}

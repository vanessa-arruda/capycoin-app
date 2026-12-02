import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api, call } from '@/api/client';
import { BrandRow } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { householdsKey, useSession } from '@/session/session';

function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** A new parent's first screen: create the household. */
export default function Setup() {
  const { signOut } = useSession();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [timezone, setTimezone] = useState(deviceTimezone);

  const create = useMutation({
    mutationFn: () =>
      call(api.POST('/households', { body: { name: name.trim(), timezone: timezone.trim() } })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: householdsKey });
      router.replace('/');
    },
  });

  return (
    <Screen className="gap-6 px-6 pt-8">
      <BrandRow />
      <View className="gap-2">
        <Text weight="extrabold" accessibilityRole="header" className="text-[28px] leading-9">
          Set up your household
        </Text>
        <Text className="leading-6 text-ink-2">
          A household is your family in Capycoin. You add the kids, tasks and prizes to it, and
          can invite another parent.
        </Text>
      </View>
      <TextField
        label="Household name"
        value={name}
        onChangeText={setName}
        placeholder="The Capys"
        autoCapitalize="words"
        maxLength={100}
      />
      <TextField
        label="Time zone"
        value={timezone}
        onChangeText={setTimezone}
        autoCapitalize="none"
        autoCorrect={false}
        hint="Days and deadlines follow this time zone. We took it from this device."
      />
      {create.error ? <Notice text={create.error.message} /> : null}
      <Button
        label="Create household"
        disabled={!name.trim() || !timezone.trim()}
        loading={create.isPending}
        onPress={() => create.mutate()}
      />
      <Button label="Log out" variant="ghost" size="md" onPress={() => void signOut()} />
    </Screen>
  );
}

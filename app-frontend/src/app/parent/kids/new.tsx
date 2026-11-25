import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api, call } from '@/api/client';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import {
  AdminOnly,
  EmailCodeFields,
  normalizeUsername,
  useEmailCode,
  usernameError,
  usernameHint,
  usernameValid,
} from '@/features/parent/kid-login';
import { parentKeys } from '@/features/parent/queries';
import { useSignedIn } from '@/session/session';

type Method = 'username' | 'email';

export default function NewKid() {
  const { household } = useSignedIn();
  if (!household.is_admin) return <AdminOnly />;
  return <NewKidForm />;
}

function NewKidForm() {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [method, setMethod] = useState<Method>('username');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const email = useEmailCode();

  const trimmed = name.trim();
  const who = trimmed || 'the kid';
  const user = normalizeUsername(username);
  const ready =
    trimmed.length > 0 &&
    (method === 'username'
      ? usernameValid(user) && password.length >= 8
      : email.ready);

  const create = useMutation({
    mutationFn: () =>
      call(
        api.POST('/households/{household_id}/kids', {
          params: { path: { household_id: household.id } },
          body:
            method === 'username'
              ? { display_name: trimmed, username: user, password }
              : { display_name: trimmed, email: email.address, code: email.code },
        }),
      ),
    onSuccess: async (kid) => {
      await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
      router.replace({ pathname: '/parent/kids/[kidId]', params: { kidId: kid.id } });
    },
  });

  return (
    <Screen
      tone="parent"
      header={<BackHeader title="Add a kid" fallback="/parent/kids" />}
      footer={
        <View className="gap-3">
          {create.error ? <Notice text={create.error.message} /> : null}
          <Button
            label={trimmed ? `Add ${trimmed}` : 'Add the kid'}
            disabled={!ready}
            loading={create.isPending}
            onPress={() => create.mutate()}
          />
        </View>
      }>
      <TextField label="Name" value={name} onChangeText={setName} maxLength={100} placeholder="Their first name" />

      <View className="gap-3">
        <Text weight="extrabold" accessibilityRole="header" className="text-lg">
          How does {who} log in?
        </Text>
        <Segmented
          label="Login method"
          options={[
            { value: 'username', label: 'Username' },
            { value: 'email', label: 'Email' },
          ]}
          value={method}
          onChange={setMethod}
        />
        {method === 'username' ? (
          <>
            <TextField
              label="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              maxLength={50}
              error={usernameError(user)}
              hint={usernameHint}
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              maxLength={128}
              hint="At least 8 characters."
            />
          </>
        ) : (
          <EmailCodeFields state={email} />
        )}
      </View>
    </Screen>
  );
}

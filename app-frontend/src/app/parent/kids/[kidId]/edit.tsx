import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api, call, type Schemas } from '@/api/client';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { ErrorState, Loading } from '@/components/ui/states';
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
import { type Kid, parentKeys, useKid } from '@/features/parent/queries';
import { useSignedIn } from '@/session/session';

export default function EditKid() {
  const { kidId } = useLocalSearchParams<{ kidId: string }>();
  const { household } = useSignedIn();
  const kid = useKid(kidId);
  const fallback = { pathname: '/parent/kids/[kidId]', params: { kidId } } as const;

  if (!household.is_admin) return <AdminOnly />;
  if (kid.isPending || kid.error) {
    return (
      <Screen tone="parent" header={<BackHeader title="Edit login" fallback={fallback} />}>
        {kid.error ? <ErrorState message={kid.error.message} onRetry={() => void kid.refetch()} /> : <Loading />}
      </Screen>
    );
  }
  return <EditForm key={kid.data.id} kid={kid.data} />;
}

function EditForm({ kid }: { kid: Kid }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(kid.display_name);
  const [username, setUsername] = useState(kid.username ?? '');
  const [password, setPassword] = useState('');
  const email = useEmailCode(kid.email ?? '');

  const trimmed = name.trim();
  const user = normalizeUsername(username);
  const nameChanged = trimmed !== kid.display_name;
  const usernameChanged = user !== (kid.username ?? '');
  const emailChanged = email.address !== (kid.email ?? '');
  const addingUsername = !kid.username && !!user;

  const changes: Schemas['KidUpdate'] = {};
  if (nameChanged) changes.display_name = trimmed;
  if (usernameChanged) changes.username = user || null;
  if (password) changes.password = password;
  if (emailChanged) {
    changes.email = email.address || null;
    if (email.address) changes.code = email.code;
  }

  const valid =
    trimmed.length > 0 &&
    (!user || usernameValid(user)) &&
    (!password || password.length >= 8) &&
    (!addingUsername || password.length >= 8) &&
    (!emailChanged || !email.address || email.ready);
  const changed = Object.keys(changes).length > 0;
  const kidName = trimmed || kid.display_name;

  const save = useMutation({
    mutationFn: () =>
      call(
        api.PATCH('/households/{household_id}/kids/{kid_id}', {
          params: { path: { household_id: household.id, kid_id: kid.id } },
          body: changes,
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/parent/kids/[kidId]', params: { kidId: kid.id } });
    },
  });

  return (
    <Screen
      tone="parent"
      header={
        <BackHeader
          title="Edit login"
          fallback={{ pathname: '/parent/kids/[kidId]', params: { kidId: kid.id } }}
        />
      }>
      <TextField label="Name" value={name} onChangeText={setName} maxLength={100} />

      <View className="gap-3">
        <Text weight="extrabold" accessibilityRole="header" className="text-lg">
          Username and password
        </Text>
        <TextField
          label="Username"
          optional={!!kid.email}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          maxLength={50}
          error={usernameError(user)}
          hint={kid.username && kid.email ? `${usernameHint} Leave it empty to remove it.` : usernameHint}
        />
        <TextField
          label="New password"
          optional={!addingUsername}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          maxLength={128}
          hint={
            addingUsername
              ? `At least 8 characters, so ${kidName} can log in with the username.`
              : `At least 8 characters. Setting a password logs ${kidName} out of other devices.`
          }
        />
      </View>

      <EmailCodeFields
        state={email}
        needsCode={emailChanged && !!email.address}
        hint={
          kid.email
            ? `To change it we send a code to the new address.${kid.username ? ' Leave it empty to remove it.' : ''}`
            : 'We send a code to this address. Only an address you can read gets saved.'
        }
      />

      {save.error ? <Notice text={save.error.message} /> : null}
      <Button label="Save" disabled={!changed || !valid} loading={save.isPending} onPress={() => save.mutate()} />

      <RemoveKid kid={kid} />
    </Screen>
  );
}

function RemoveKid({ kid }: { kid: Kid }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const remove = useMutation({
    mutationFn: () =>
      call(
        api.DELETE('/households/{household_id}/kids/{kid_id}', {
          params: { path: { household_id: household.id, kid_id: kid.id } },
        }),
      ),
    onSuccess: async () => {
      router.dismissTo('/parent/kids');
      // The kid is gone, so their own queries would only get 404.
      queryClient.removeQueries({ queryKey: parentKeys.kid(household.id, kid.id) });
      await queryClient.invalidateQueries({
        queryKey: parentKeys.all(household.id),
        predicate: (query) => query.queryKey[3] !== kid.id,
      });
    },
  });

  return (
    <View className="mt-4 gap-3 rounded-[20px] border-[1.5px] border-danger-border bg-white p-5">
      <Text weight="extrabold" accessibilityRole="header" className="text-lg text-danger">
        Remove {kid.display_name}
      </Text>
      <Text className="text-[15px] leading-6 text-ink-2">
        Removes {kid.display_name} and all their tasks, coins and requests. This cannot be undone.
      </Text>
      {remove.error ? <Notice text={remove.error.message} /> : null}
      {confirming ? (
        <View className="flex-row gap-2.5">
          <Button
            label="Cancel"
            variant="secondary"
            size="md"
            className="flex-1"
            onPress={() => setConfirming(false)}
          />
          <Button
            label="Remove for good"
            size="md"
            className="flex-[2] border-danger bg-danger"
            loading={remove.isPending}
            onPress={() => remove.mutate()}
          />
        </View>
      ) : (
        <Button
          label={`Remove ${kid.display_name}`}
          variant="danger"
          size="md"
          className="self-start"
          onPress={() => setConfirming(true)}
        />
      )}
    </View>
  );
}

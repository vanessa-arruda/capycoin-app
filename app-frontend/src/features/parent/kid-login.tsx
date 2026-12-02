import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api, call } from '@/api/client';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useSignedIn } from '@/session/session';

const USERNAME = /^[a-z0-9_.-]{3,50}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const usernameHint = '3 to 50 letters, numbers, dots, dashes or underscores.';

export function normalizeUsername(text: string): string {
  return text.trim().toLowerCase();
}

export function usernameValid(username: string): boolean {
  return USERNAME.test(username);
}

/** Shown while typing, so only for characters a username cannot have. */
export function usernameError(username: string): string | null {
  return /^[a-z0-9_.-]*$/.test(username) ? null : 'Use only letters, numbers, dots, dashes or underscores.';
}

export function looksLikeEmail(email: string): boolean {
  return EMAIL.test(email);
}

/** An email address for a kid, and the code sent to it to prove it can be read. */
export function useEmailCode(initial = '') {
  const { household } = useSignedIn();
  const [email, setEmail] = useState(initial);
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const address = email.trim().toLowerCase();

  const send = useMutation({
    mutationFn: (to: string) =>
      call(
        api.POST('/households/{household_id}/kids/email-code', {
          params: { path: { household_id: household.id } },
          body: { email: to },
        }),
      ),
    onSuccess: (_data, to) => {
      setSentTo(to);
      setCode('');
    },
  });

  return {
    email,
    setEmail,
    code,
    setCode,
    address,
    send,
    sent: sentTo !== null && sentTo === address,
    ready: sentTo !== null && sentTo === address && /^\d{6}$/.test(code),
  };
}

export type EmailCode = ReturnType<typeof useEmailCode>;

/** Email field with "Send a code", then the code field once it was sent. */
export function EmailCodeFields({
  state,
  needsCode = true,
  hint = 'We send a code to this address. Only an address you can read gets saved.',
}: {
  state: EmailCode;
  needsCode?: boolean;
  hint?: string;
}) {
  const { address, send, sent } = state;
  return (
    <View className="gap-3">
      <TextField
        label="Email"
        value={state.email}
        onChangeText={state.setEmail}
        inputMode="email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        placeholder="their email"
        hint={hint}
      />
      {needsCode ? (
        <>
          <Button
            label={sent ? 'Send a new code' : 'Send a code'}
            variant="secondary"
            size="md"
            className="self-start"
            disabled={!looksLikeEmail(address)}
            loading={send.isPending}
            onPress={() => send.mutate(address)}
          />
          {send.error ? <Notice text={send.error.message} /> : null}
        </>
      ) : null}
      {needsCode && sent ? (
        <View className="gap-1.5">
          <TextField
            label="Code"
            value={state.code}
            onChangeText={(text) => state.setCode(text.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            placeholder="6 digits"
            maxLength={6}
            inputClassName="font-nunito-extrabold text-[22px]"
          />
          <Text className="text-sm text-muted">We sent it to {address}.</Text>
        </View>
      ) : null}
    </View>
  );
}

/** For parents who are not the admin, on the kid login screens. */
export function AdminOnly() {
  return (
    <Screen tone="parent" header={<BackHeader fallback="/parent/kids" />}>
      <Notice text="Only the household admin can add kids and change their login." />
      <Button label="Back to kids" variant="secondary" onPress={() => router.replace('/parent/kids')} />
    </Screen>
  );
}

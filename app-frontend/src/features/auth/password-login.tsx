import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { api, call } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useSession } from '@/session/session';

export function PasswordLogin({ onSignedIn }: { onSignedIn?: () => void }) {
  const { signIn } = useSession();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');

  const submit = useMutation({
    mutationFn: () => call(api.POST('/auth/login', { body: { login: login.trim(), password } })),
    onSuccess: async (result) => {
      await signIn(result);
      onSignedIn?.();
    },
  });
  const ready = !!login.trim() && !!password;

  return (
    <View className="gap-4">
      <TextField
        label="Username"
        value={login}
        onChangeText={setLogin}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => ready && submit.mutate()}
      />
      {submit.error ? <Notice text={submit.error.message} /> : null}
      <Button label="Log in" disabled={!ready} loading={submit.isPending} onPress={() => submit.mutate()} />
      <Text className="text-center text-sm leading-5 text-muted">
        Kids: a parent can tell you your username.
      </Text>
    </View>
  );
}

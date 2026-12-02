import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { api, ApiError, call } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { nameFromEmail } from '@/lib/format';
import { useSession } from '@/session/session';

type Props = {
  // Shown under the email field.
  emailHint: string;
  submitLabel?: string;
  // Called after the session is saved.
  onSignedIn?: () => void;
};

/** Log in or sign up with a 6-digit code sent by email. */
export function EmailCodeLogin({ emailHint, submitLabel = 'Log in', onSignedIn }: Props) {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');

  const request = useMutation({
    mutationFn: () => call(api.POST('/auth/otp/request', { body: { email: email.trim() } })),
    onSuccess: () => {
      setCode('');
      setStep('code');
    },
  });

  const verify = useMutation({
    mutationFn: async () => {
      const body = { email: email.trim(), code };
      try {
        return await call(api.POST('/auth/otp/verify', { body }));
      } catch (error) {
        // A new email needs a name for the new account. The code is still
        // valid, so send it again with a name taken from the email.
        if (error instanceof ApiError && error.status === 422 && error.message.includes('display_name')) {
          const display_name = nameFromEmail(body.email);
          return call(api.POST('/auth/otp/verify', { body: { ...body, display_name } }));
        }
        throw error;
      }
    },
    onSuccess: async (result) => {
      await signIn(result);
      onSignedIn?.();
    },
  });

  if (step === 'email') {
    return (
      <View className="gap-4">
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          inputMode="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={() => email.trim() && request.mutate()}
        />
        {request.error ? <Notice text={request.error.message} /> : null}
        <Button
          label="Send me a code"
          disabled={!email.trim()}
          loading={request.isPending}
          onPress={() => request.mutate()}
        />
        <Text className="text-center text-sm leading-5 text-muted">{emailHint}</Text>
      </View>
    );
  }

  return (
    <View className="gap-4">
      <Text className="text-base leading-6">
        We sent a 6-digit code to <Text weight="extrabold">{email.trim()}</Text>. It works for 10
        minutes.
      </Text>
      <TextField
        label="Code"
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => code.length === 6 && verify.mutate()}
        inputClassName="h-[60px] text-center font-nunito-extrabold text-[26px] tracking-[6px]"
      />
      {verify.error ? <Notice text={verify.error.message} /> : null}
      <Button
        label={submitLabel}
        disabled={code.length !== 6}
        loading={verify.isPending}
        onPress={() => verify.mutate()}
      />
      <Button
        label="Use a different email"
        variant="ghost"
        size="md"
        onPress={() => {
          verify.reset();
          setStep('email');
        }}
      />
    </View>
  );
}

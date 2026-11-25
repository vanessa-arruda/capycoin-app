import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BrandStack } from '@/components/brand';
import { Screen } from '@/components/ui/screen';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { EmailCodeLogin } from '@/features/auth/email-code-login';
import { PasswordLogin } from '@/features/auth/password-login';

export default function Login() {
  const [method, setMethod] = useState<'email' | 'username'>('email');
  const done = () => router.replace('/');

  return (
    <Screen className="gap-7 px-6 pt-10">
      <View className="items-center gap-3.5">
        <BrandStack />
        <Text className="text-center text-muted">Earn coins, save up, get the good stuff.</Text>
      </View>
      <Segmented
        label="How to log in"
        value={method}
        onChange={setMethod}
        options={[
          { value: 'email', label: 'Email code' },
          { value: 'username', label: 'Username' },
        ]}
        className="bg-kid-tabs"
      />
      {method === 'email' ? (
        <EmailCodeLogin
          emailHint="New here? Enter your email and we will set up a parent account."
          onSignedIn={done}
        />
      ) : (
        <PasswordLogin onSignedIn={done} />
      )}
    </Screen>
  );
}

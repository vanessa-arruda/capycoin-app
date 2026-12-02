import { router } from 'expo-router';
import { ChevronLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { colors } from '@/theme/colors';

import { IconButton } from './icon-button';
import { Text } from './text';

type Props = {
  title?: string;
  // Where to go when there is no screen to go back to (a reloaded web page).
  fallback: Parameters<typeof router.replace>[0];
  close?: boolean;
  right?: ReactNode;
};

export function BackHeader({ title, fallback, close = false, right }: Props) {
  const back = () => (router.canGoBack() ? router.back() : router.replace(fallback));
  const Icon = close ? X : ChevronLeft;
  return (
    <View className="min-h-12 flex-row items-center gap-2">
      <IconButton
        label={close ? 'Close' : 'Back'}
        icon={<Icon size={22} color={colors.ink.DEFAULT} strokeWidth={2.2} />}
        onPress={back}
      />
      {title ? (
        <Text weight="extrabold" accessibilityRole="header" className="flex-1 text-xl">
          {title}
        </Text>
      ) : (
        <View className="flex-1" />
      )}
      {right}
    </View>
  );
}

import { ActivityIndicator, View } from 'react-native';

import { cn } from '@/lib/cn';
import { colors } from '@/theme/colors';

import { Button } from './button';
import { Text } from './text';

export function Loading({ className }: { className?: string }) {
  return (
    <View className={cn('flex-1 items-center justify-center p-8', className)}>
      <ActivityIndicator size="large" color={colors.teal.DEFAULT} accessibilityLabel="Loading" />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View accessibilityRole="alert" className="items-center gap-3 rounded-[20px] bg-white px-5 py-7">
      <Text weight="extrabold" className="text-lg">
        That did not work
      </Text>
      <Text className="text-center text-[15px] text-muted">{message}</Text>
      {onRetry ? <Button label="Try again" variant="secondary" size="md" onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <View className="items-center gap-1.5 rounded-[18px] bg-white px-5 py-7">
      <Text weight="extrabold" className="text-lg">
        {title}
      </Text>
      {text ? <Text className="text-center text-sm text-muted">{text}</Text> : null}
    </View>
  );
}

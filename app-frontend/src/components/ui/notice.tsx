import { CircleAlert } from 'lucide-react-native';
import { View } from 'react-native';

import { cn } from '@/lib/cn';
import { colors } from '@/theme/colors';

import { Text } from './text';

/** A warning box, for errors and things that block an action. */
export function Notice({ text, className }: { text: string; className?: string }) {
  return (
    <View
      accessibilityRole="alert"
      className={cn('flex-row items-start gap-2 rounded-xl bg-warn-light px-3 py-2.5', className)}>
      <CircleAlert size={18} color={colors.warn.DEFAULT} strokeWidth={2.2} />
      <Text weight="bold" className="flex-1 text-sm leading-5 text-warn">
        {text}
      </Text>
    </View>
  );
}

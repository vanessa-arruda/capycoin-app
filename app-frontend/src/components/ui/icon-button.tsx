import type { ReactNode } from 'react';
import { Pressable, type PressableProps, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Text } from './text';

type Props = Omit<PressableProps, 'children'> & {
  label: string;
  icon: ReactNode;
  badge?: number;
  className?: string;
};

/** A round icon button. `label` is read by screen readers. */
export function IconButton({ label, icon, badge, className, ...props }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      className={cn('h-11 w-11 items-center justify-center rounded-full bg-white active:opacity-70', className)}
      {...props}>
      {icon}
      {badge ? (
        <View className="absolute -right-0.5 top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-dot px-1">
          <Text weight="extrabold" className="text-[10px] leading-3 text-white">
            {badge > 9 ? '9+' : badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

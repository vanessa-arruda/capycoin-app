import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Text } from './text';

type Props<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

export function Segmented<T extends string>({ label, options, value, onChange, className }: Props<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className={cn('flex-row gap-1 rounded-[14px] bg-segment p-1', className)}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(option.value)}
            className={cn(
              'h-11 flex-1 items-center justify-center rounded-[11px]',
              on && 'bg-white shadow-sm',
            )}>
            <Text weight={on ? 'extrabold' : 'bold'} className={cn('text-[15px]', on ? 'text-ink' : 'text-ink-2')}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

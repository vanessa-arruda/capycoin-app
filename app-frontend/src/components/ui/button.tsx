import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, type PressableProps, View } from 'react-native';

import { cn } from '@/lib/cn';
import { colors } from '@/theme/colors';

import { Text } from './text';

const VARIANTS = {
  primary: { box: 'bg-teal border-teal', text: 'text-white', spinner: '#FFFFFF' },
  secondary: { box: 'bg-white border-border', text: 'text-ink', spinner: colors.ink.DEFAULT },
  ghost: { box: 'bg-transparent border-transparent', text: 'text-teal', spinner: colors.teal.DEFAULT },
  danger: { box: 'bg-white border-warn', text: 'text-warn', spinner: colors.warn.DEFAULT },
  destructive: { box: 'bg-white border-danger-border', text: 'text-danger', spinner: colors.danger.DEFAULT },
};

const SIZES = {
  lg: { box: 'h-[54px] rounded-2xl px-5', text: 'text-[17px]' },
  md: { box: 'h-11 rounded-xl px-4', text: 'text-[15px]' },
};

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  loading?: boolean;
  icon?: ReactNode;
  className?: string;
};

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled,
  icon,
  className,
  ...props
}: ButtonProps) {
  const off = disabled || loading;
  const look = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: loading }}
      disabled={off}
      className={cn(
        'flex-row items-center justify-center gap-2 border-[1.5px] active:opacity-80',
        SIZES[size].box,
        look.box,
        disabled && 'border-transparent bg-[#E6EAEE]',
        className,
      )}
      {...props}>
      {loading ? (
        <ActivityIndicator color={look.spinner} />
      ) : (
        <>
          {icon ? <View>{icon}</View> : null}
          <Text
            weight="extrabold"
            className={cn(SIZES[size].text, look.text, disabled && 'text-subtle')}
            numberOfLines={1}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

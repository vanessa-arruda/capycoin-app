import { useState } from 'react';
import { TextInput, type TextInputProps, View } from 'react-native';

import { cn } from '@/lib/cn';
import { colors } from '@/theme/colors';

import { Text } from './text';

export type TextFieldProps = TextInputProps & {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string | null;
  className?: string;
  inputClassName?: string;
};

export function TextField({
  label,
  optional,
  hint,
  error,
  className,
  inputClassName,
  multiline,
  ...props
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View className={cn('gap-1.5', className)}>
      <Text weight="extrabold" className="text-[15px]">
        {label}
        {optional ? (
          <Text weight="semibold" className="text-[15px] text-muted">
            {' '}
            (optional)
          </Text>
        ) : null}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.subtle}
        multiline={multiline}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        className={cn(
          'rounded-[14px] border-[1.5px] bg-white px-3.5 font-nunito text-[17px] text-ink',
          multiline ? 'min-h-[84px] py-3' : 'h-[52px]',
          focused ? 'border-teal' : error ? 'border-warn' : 'border-border',
          inputClassName,
        )}
        style={multiline ? { textAlignVertical: 'top' } : undefined}
        {...props}
      />
      {error ? (
        <Text weight="bold" className="text-sm text-warn" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text className="text-sm text-muted">{hint}</Text>
      ) : null}
    </View>
  );
}

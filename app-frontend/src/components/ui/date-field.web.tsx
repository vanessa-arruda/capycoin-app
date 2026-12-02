import { useId } from 'react';
import { View } from 'react-native';

import { colors } from '@/theme/colors';

import { Text } from './text';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  error?: string | null;
};

/** A calendar day, with the browser's date picker. */
export function DateField({ label, value, onChange, optional, error }: Props) {
  const id = useId();
  return (
    <View className="gap-1.5">
      <label htmlFor={id}>
        <Text weight="extrabold" className="text-[15px]">
          {label}
          {optional ? (
            <Text weight="semibold" className="text-[15px] text-muted">
              {' '}
              (optional)
            </Text>
          ) : null}
        </Text>
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          height: 52,
          borderRadius: 14,
          border: `1.5px solid ${error ? colors.warn.DEFAULT : colors.border}`,
          background: '#FFFFFF',
          padding: '0 12px',
          fontFamily: 'Nunito_400Regular',
          fontSize: 16,
          color: colors.ink.DEFAULT,
          boxSizing: 'border-box',
          width: '100%',
        }}
      />
      {error ? (
        <Text weight="bold" className="text-sm text-warn">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

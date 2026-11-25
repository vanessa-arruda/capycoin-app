import { Pressable, TextInput, View } from 'react-native';

import { Coin } from './coin';
import { Text } from './text';

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
};

/** A coin amount with − and + buttons, as in the new task form. */
export function CoinStepper({ label, value, onChange, step = 5, min = 1, max = 1_000_000 }: Props) {
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  const button = (sign: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${step} ${sign < 0 ? 'fewer' : 'more'} coins`}
      onPress={() => set(value + sign * step)}
      className="h-[52px] w-[52px] items-center justify-center rounded-[14px] border-[1.5px] border-border bg-white active:opacity-70">
      <Text weight="extrabold" className="text-2xl">
        {sign < 0 ? '−' : '+'}
      </Text>
    </Pressable>
  );
  return (
    <View className="gap-1.5">
      <Text weight="extrabold" className="text-[15px]">
        {label}
      </Text>
      <View className="flex-row items-center gap-2">
        {button(-1)}
        <View className="h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-border bg-white">
          <Coin size={24} />
          <TextInput
            accessibilityLabel={label}
            inputMode="numeric"
            keyboardType="number-pad"
            value={String(value)}
            onChangeText={(text) => {
              const n = Number(text.replace(/\D/g, ''));
              if (Number.isFinite(n)) onChange(Math.min(max, n));
            }}
            onBlur={() => set(value)}
            className="w-24 text-center font-nunito-extrabold text-[22px] text-ink"
          />
        </View>
        {button(1)}
      </View>
    </View>
  );
}

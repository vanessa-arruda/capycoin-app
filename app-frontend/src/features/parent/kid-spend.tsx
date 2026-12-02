import { View } from 'react-native';

import { Coin } from '@/components/ui/coin';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/cn';
import { spendable } from '@/lib/format';

import type { Kid } from './queries';

/** A kid's coins on a card: the coin, the amount, and what it means. */
export function KidSpend({ kid }: { kid: Kid }) {
  const spend = spendable(kid.available);
  return (
    <View>
      <View className="flex-row items-center gap-2">
        <Coin size={26} />
        <Text
          weight="extrabold"
          className={cn('text-[28px] leading-9 tracking-tight', spend.short ? 'text-warn' : 'text-ink')}>
          {spend.amount}
        </Text>
      </View>
      <Text weight="semibold" className="text-[13px] text-muted">
        <Text weight="bold" className={cn('text-[13px]', spend.short ? 'text-warn' : 'text-ink')}>
          {spend.label}
        </Text>
        {kid.reserved > 0 ? ` · ${kid.reserved} set aside for prizes` : ''}
      </Text>
    </View>
  );
}

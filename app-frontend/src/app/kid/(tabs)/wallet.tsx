import { View } from 'react-native';

import type { Schemas } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useKidTransactions, useWallet } from '@/features/kid/queries';
import { cn } from '@/lib/cn';
import { coins, day, signedCoins } from '@/lib/format';

type Entry = Schemas['TransactionResponse'];

export default function KidWallet() {
  const wallet = useWallet();
  const history = useKidTransactions();
  const entries = history.data?.pages.flatMap((p) => p.items) ?? [];
  const refresh = () => {
    void wallet.refetch();
    void history.refetch();
  };

  return (
    <Screen className="gap-[18px] pt-5" refreshing={history.isRefetching} onRefresh={refresh}>
      <Text weight="extrabold" accessibilityRole="header" className="text-[28px]">
        Wallet
      </Text>

      {wallet.error ? (
        <ErrorState message={wallet.error.message} onRetry={refresh} />
      ) : wallet.data ? (
        <>
          <View className="gap-3.5 rounded-3xl bg-white p-[18px]">
            <View className="flex-row items-baseline justify-between">
              <Text weight="bold" className="text-[15px] text-muted">
                All my coins
              </Text>
              <Text weight="extrabold" className="text-[30px]">
                {coins(wallet.data.balance)}
              </Text>
            </View>
            {wallet.data.balance > 0 ? (
              <View className="h-3.5 flex-row gap-[3px] overflow-hidden rounded-[7px]">
                {wallet.data.available > 0 ? (
                  <View className="bg-teal" style={{ flex: wallet.data.available }} />
                ) : null}
                {wallet.data.reserved > 0 ? (
                  <View className="bg-gold" style={{ flex: wallet.data.reserved }} />
                ) : null}
              </View>
            ) : null}
            <View className="flex-row gap-2.5">
              <Legend color="bg-teal" value={coins(wallet.data.available)} label="to spend" />
              <Legend color="bg-gold" value={coins(wallet.data.reserved)} label="set aside for prizes" />
            </View>
          </View>
          <View className="flex-row gap-2.5">
            <View className="flex-1 rounded-[20px] bg-teal-light px-4 py-3.5">
              <Text weight="bold" className="text-[13px] text-teal-dark">
                Earned this week
              </Text>
              <Text weight="extrabold" className="text-2xl text-teal-dark">
                {signedCoins(wallet.data.this_week.earned)}
              </Text>
            </View>
            <View className="flex-1 rounded-[20px] bg-white px-4 py-3.5">
              <Text weight="bold" className="text-[13px] text-muted">
                Spent this week
              </Text>
              <Text weight="extrabold" className="text-2xl">
                {wallet.data.this_week.spent}
              </Text>
            </View>
          </View>
        </>
      ) : (
        <Loading />
      )}

      <View className="gap-2">
        <Text weight="extrabold" accessibilityRole="header" className="text-[19px]">
          What happened
        </Text>
        {history.isPending ? (
          <Loading />
        ) : history.error ? (
          <ErrorState message={history.error.message} onRetry={refresh} />
        ) : entries.length === 0 ? (
          <EmptyState title="Nothing yet" text="Coins you earn and spend show up here." />
        ) : (
          groupByDay(entries).map(([label, items]) => (
            <View key={label} className="gap-1.5 pt-1.5">
              <Text weight="extrabold" className="text-[13px] uppercase tracking-wider text-muted">
                {label}
              </Text>
              <View className="overflow-hidden rounded-[20px] bg-white">
                {items.map((entry, i) => (
                  <EntryRow key={entry.id} entry={entry} last={i === items.length - 1} />
                ))}
              </View>
            </View>
          ))
        )}
        {history.hasNextPage ? (
          <Button
            label="Show older"
            variant="ghost"
            size="md"
            loading={history.isFetchingNextPage}
            onPress={() => void history.fetchNextPage()}
          />
        ) : null}
      </View>
    </Screen>
  );
}

function Legend({ color, value, label }: { color: string; value: string; label: string }) {
  return (
    <View className="flex-1 flex-row items-start gap-2">
      <View className={cn('mt-1 h-3 w-3 rounded-[3px]', color)} />
      <View>
        <Text weight="extrabold" className="text-xl">
          {value}
        </Text>
        <Text weight="semibold" className="text-[13px] text-muted">
          {label}
        </Text>
      </View>
    </View>
  );
}

function groupByDay(entries: Entry[]): [string, Entry[]][] {
  const groups: [string, Entry[]][] = [];
  for (const entry of entries) {
    const label = day(entry.created_at);
    const last = groups.at(-1);
    if (last && last[0] === label) last[1].push(entry);
    else groups.push([label, [entry]]);
  }
  return groups;
}

function describeEntry(entry: Entry): { title: string; sub: string } {
  const by = entry.created_by_name ?? 'a parent';
  if (entry.kind === 'task_reward') return { title: entry.task_title ?? 'Task', sub: `Task checked by ${by}` };
  if (entry.kind === 'prize_claim') return { title: entry.prize_name ?? 'Prize', sub: `Prize, OK from ${by}` };
  return {
    title: entry.amount > 0 ? 'Coins added' : 'Coins removed',
    sub: entry.note ? `${by}: ${entry.note}` : `By ${by}`,
  };
}

function EntryRow({ entry, last }: { entry: Entry; last: boolean }) {
  const { title, sub } = describeEntry(entry);
  const plus = entry.amount > 0;
  const gift = entry.kind === 'manual_adjustment' && plus;
  return (
    <View className={cn('flex-row items-center gap-3 px-3.5 py-3', !last && 'border-b border-[#EEF1F3]')}>
      <View
        className={cn(
          'h-10 w-10 items-center justify-center rounded-full',
          gift ? 'bg-gold-light' : plus ? 'bg-teal-light' : 'bg-[#F2F5F7]',
        )}>
        <Text weight="extrabold" className={cn('text-[15px]', gift ? 'text-gold-dark' : plus ? 'text-teal-dark' : 'text-ink-2')}>
          {plus ? '+' : '−'}
        </Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text weight="extrabold">{title}</Text>
        <Text weight="semibold" className="text-[13px] text-muted">
          {sub}
        </Text>
      </View>
      <Text weight="extrabold" className={cn('text-[17px]', plus ? 'text-teal-dark' : 'text-ink')}>
        {signedCoins(entry.amount)}
      </Text>
    </View>
  );
}

import { Link } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { Schemas } from '@/api/client';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/cn';
import { day, signedCoins, time } from '@/lib/format';

import { type TransactionFilters, useHouseholdTransactions, useKids } from './queries';

type Entry = Schemas['HouseholdTransactionResponse'];
type Kind = Schemas['CreditTransactionKind'];

const KINDS: { value: Kind | undefined; label: string }[] = [
  { value: undefined, label: 'Everything' },
  { value: 'task_reward', label: 'Tasks' },
  { value: 'prize_claim', label: 'Prizes' },
  { value: 'manual_adjustment', label: 'Adjustments' },
];

const TAGS: Record<Kind, { label: string; box: string; text: string }> = {
  task_reward: { label: 'Task', box: 'bg-teal-light', text: 'text-teal-dark' },
  prize_claim: { label: 'Prize', box: 'bg-gold-light', text: 'text-gold-dark' },
  manual_adjustment: { label: 'Adjustment', box: 'bg-[#E6EAEE]', text: 'text-ink-2' },
};

function what(entry: Entry): string {
  if (entry.kind === 'task_reward') return entry.task_title ?? 'Task';
  if (entry.kind === 'prize_claim') return entry.prize_name ?? 'Prize';
  return entry.note ?? (entry.amount > 0 ? 'Coins added' : 'Coins removed');
}

function whenLabel(iso: string): string {
  const label = day(iso);
  return label === 'Today' || label === 'Yesterday' ? `${label} ${time(iso)}` : label;
}

type Props = {
  // Show only the newest entries, with a link to the full history.
  preview?: number;
  // Lay it out as a table, for wide screens.
  table: boolean;
};

/** Every kid's coin history in the household, filtered by kid and kind. */
export function CoinHistory({ preview, table }: Props) {
  const kids = useKids();
  const [filters, setFilters] = useState<TransactionFilters>({});
  const history = useHouseholdTransactions(filters);
  const all = history.data?.pages.flatMap((p) => p.items) ?? [];
  const entries = preview ? all.slice(0, preview) : all;

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap items-center gap-2.5">
        <Text weight="extrabold" accessibilityRole="header" className="flex-1 text-[19px]">
          Coin history
        </Text>
        {preview ? (
          <Link href="/parent/history" asChild>
            <Pressable accessibilityRole="link" className="h-11 justify-center px-2">
              <Text weight="extrabold" className="text-[15px] text-teal">
                See all
              </Text>
            </Pressable>
          </Link>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1.5">
        <Chip label="All kids" on={!filters.kid_id} onPress={() => setFilters({ ...filters, kid_id: undefined })} />
        {(kids.data ?? []).map((kid) => (
          <Chip
            key={kid.id}
            label={kid.display_name}
            on={filters.kid_id === kid.id}
            onPress={() => setFilters({ ...filters, kid_id: kid.id })}
          />
        ))}
      </ScrollView>
      {preview ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1.5">
          {KINDS.map((k) => (
            <Chip
              key={k.label}
              label={k.label}
              on={filters.kind === k.value}
              onPress={() => setFilters({ ...filters, kind: k.value })}
            />
          ))}
        </ScrollView>
      )}

      {history.isPending ? (
        <Loading />
      ) : history.error ? (
        <ErrorState message={history.error.message} onRetry={() => void history.refetch()} />
      ) : entries.length === 0 ? (
        <EmptyState title="No coins moved yet" text="Rewards, prizes and coins you add or remove show up here." />
      ) : (
        <View className="overflow-hidden rounded-[18px] border border-line bg-white">
          {table ? <Table entries={entries} /> : <List entries={entries} />}
          {!preview && history.hasNextPage ? (
            <Button
              label="Load older"
              variant="ghost"
              size="md"
              loading={history.isFetchingNextPage}
              onPress={() => void history.fetchNextPage()}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      className={cn(
        'h-10 justify-center rounded-full px-3.5',
        on ? 'bg-ink' : 'border-[1.5px] border-border bg-white',
      )}>
      <Text weight={on ? 'extrabold' : 'bold'} className={cn('text-sm', on ? 'text-white' : 'text-ink')}>
        {label}
      </Text>
    </Pressable>
  );
}

const COLUMNS = [
  { label: 'When', className: 'w-[120px]' },
  { label: 'Kid', className: 'w-[90px]' },
  { label: 'What', className: 'flex-1' },
  { label: 'Type', className: 'w-[110px]' },
  { label: 'By', className: 'w-[90px]' },
  { label: 'Coins', className: 'w-[70px] items-end' },
];

function Table({ entries }: { entries: Entry[] }) {
  return (
    <View accessibilityRole="list">
      <View className="flex-row border-b border-line px-4 py-3">
        {COLUMNS.map((c) => (
          <View key={c.label} className={c.className}>
            <Text weight="bold" className="text-[13px] text-muted">
              {c.label}
            </Text>
          </View>
        ))}
      </View>
      {entries.map((e) => {
        const tag = TAGS[e.kind];
        return (
          <View key={e.id} accessibilityRole="none" className="flex-row items-center border-b border-[#F0F2F4] px-4 py-3">
            <Text className="w-[120px] text-sm text-muted">{whenLabel(e.created_at)}</Text>
            <Text weight="bold" className="w-[90px] text-sm">
              {e.kid_display_name}
            </Text>
            <Text className="flex-1 pr-3 text-sm" numberOfLines={1}>
              {what(e)}
            </Text>
            <View className="w-[110px] items-start">
              <View className={cn('rounded-lg px-2 py-[3px]', tag.box)}>
                <Text weight="extrabold" className={cn('text-xs', tag.text)}>
                  {tag.label}
                </Text>
              </View>
            </View>
            <Text className="w-[90px] text-sm text-muted">{e.created_by_name ?? ''}</Text>
            <Text
              weight="extrabold"
              className={cn('w-[70px] text-right text-sm', e.amount > 0 ? 'text-teal-dark' : 'text-ink')}>
              {signedCoins(e.amount)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function List({ entries }: { entries: Entry[] }) {
  return (
    <View>
      {entries.map((e, i) => (
        <Fragment key={e.id}>
          {i > 0 ? <View className="h-px bg-divider" /> : null}
          <View className="flex-row items-center gap-3 px-3.5 py-3">
            <View className="min-w-0 flex-1">
              <Text weight="extrabold" className="text-[15px]" numberOfLines={1}>
                {e.kid_display_name}: {what(e)}
              </Text>
              <Text weight="semibold" className="text-[13px] text-muted">
                {TAGS[e.kind].label} · {whenLabel(e.created_at)}
                {e.created_by_name ? ` · ${e.created_by_name}` : ''}
              </Text>
            </View>
            <Text weight="extrabold" className={cn('text-base', e.amount > 0 ? 'text-teal-dark' : 'text-ink')}>
              {signedCoins(e.amount)}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

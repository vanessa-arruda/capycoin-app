import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { api, call, type Schemas } from '@/api/client';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { type Claim, type Kid, parentKeys, useKid, useKidTransactions, usePendingClaims } from '@/features/parent/queries';
import { cn } from '@/lib/cn';
import { coins, day, plural, signedCoins } from '@/lib/format';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

type Entry = Schemas['TransactionResponse'];
type Direction = 'add' | 'remove';

export default function ParentKidScreen() {
  const { kidId } = useLocalSearchParams<{ kidId: string }>();
  const kid = useKid(kidId);
  const claims = usePendingClaims();
  const history = useKidTransactions(kidId);
  const [sheet, setSheet] = useState<Direction | null>(null);

  const refresh = () => {
    void kid.refetch();
    void claims.refetch();
    void history.refetch();
  };

  if (kid.isPending) {
    return (
      <Screen tone="parent" header={<Header kid={null} />}>
        <Loading />
      </Screen>
    );
  }
  if (kid.error) {
    return (
      <Screen tone="parent" header={<Header kid={null} />}>
        <ErrorState message={kid.error.message} onRetry={refresh} />
      </Screen>
    );
  }

  const pending = (claims.data?.items ?? []).filter((c) => c.kid_id === kidId);
  return (
    <Screen
      tone="parent"
      header={<Header kid={kid.data} />}
      className="gap-[18px] px-4 pt-2.5"
      refreshing={kid.isRefetching}
      onRefresh={refresh}>
      <CoinsCard kid={kid.data} claimCount={pending.length} onAdjust={setSheet} />
      <History pending={pending} history={history} onRetry={refresh} />
      <Login kid={kid.data} />
      <AdjustSheet kid={kid.data} direction={sheet} onClose={() => setSheet(null)} />
    </Screen>
  );
}

function Header({ kid }: { kid: Kid | null }) {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/parent/kids'));
  return (
    <View className="min-h-12 flex-row items-center gap-2.5">
      <IconButton
        label="Back"
        icon={<ChevronLeft size={22} color={colors.ink.DEFAULT} strokeWidth={2.2} />}
        onPress={back}
      />
      {kid ? (
        <>
          <Avatar id={kid.id} name={kid.display_name} size={40} />
          <Text weight="extrabold" accessibilityRole="header" numberOfLines={1} className="flex-1 text-[22px]">
            {kid.display_name}
          </Text>
        </>
      ) : null}
    </View>
  );
}

function CoinsCard({
  kid,
  claimCount,
  onAdjust,
}: {
  kid: Kid;
  claimCount: number;
  onAdjust: (direction: Direction) => void;
}) {
  return (
    <View accessibilityLabel="Coins" className="gap-3.5 rounded-[20px] bg-white p-[18px]">
      <View>
        <Text weight="bold" className="text-sm text-muted">
          Available
        </Text>
        <Text
          weight="extrabold"
          className={cn('text-[44px] leading-[48px] tracking-tight', kid.available < 0 && 'text-warn')}>
          {coins(kid.available)}
        </Text>
      </View>
      <View className="flex-row gap-2.5">
        <View className="flex-1 rounded-[14px] bg-parent-bg px-3 py-2.5">
          <Text weight="bold" className="text-[13px] text-muted">
            Balance
          </Text>
          <Text weight="extrabold" className="text-[19px]">
            {coins(kid.balance)}
          </Text>
        </View>
        <View className="flex-1 rounded-[14px] bg-gold-light px-3 py-2.5">
          <Text weight="bold" className="text-[13px] text-gold-dark">
            {claimCount > 0 ? `Set aside for ${plural(claimCount, 'claim')}` : 'Set aside'}
          </Text>
          <Text weight="extrabold" className="text-[19px] text-gold-text">
            {coins(kid.reserved)}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-2.5">
        <Button
          label="Remove coins"
          variant="secondary"
          className="h-12 flex-1 rounded-[14px]"
          onPress={() => onAdjust('remove')}
        />
        <Button label="Add coins" className="h-12 flex-1 rounded-[14px]" onPress={() => onAdjust('add')} />
      </View>
    </View>
  );
}

/** Today and Yesterday in lower case, for the middle of a sentence. */
function dayText(iso: string): string {
  const label = day(iso);
  return label === 'Today' || label === 'Yesterday' ? label.toLowerCase() : label;
}

function describe(entry: Entry): { title: string; sub: string } {
  const by = entry.created_by_name ?? 'a parent';
  const when = dayText(entry.created_at);
  if (entry.kind === 'task_reward') {
    return { title: entry.task_title ?? 'Task', sub: `Task · approved by ${by} · ${when}` };
  }
  if (entry.kind === 'prize_claim') {
    return { title: entry.prize_name ?? 'Prize', sub: `Prize · approved by ${by} · ${when}` };
  }
  return {
    title: `${entry.amount > 0 ? 'Added' : 'Removed'} by ${by}`,
    sub: entry.note ? `${entry.note} · ${when}` : when,
  };
}

function Row({ title, sub, amount, color, last }: { title: string; sub: string; amount: string; color: string; last: boolean }) {
  return (
    <View className={cn('flex-row items-center gap-3 px-3.5 py-3', !last && 'border-b border-divider')}>
      <View className="min-w-0 flex-1">
        <Text weight="extrabold" className="text-[15px]">
          {title}
        </Text>
        <Text weight="semibold" className="text-[13px] text-muted">
          {sub}
        </Text>
      </View>
      <Text weight="extrabold" className={cn('text-base', color)}>
        {amount}
      </Text>
    </View>
  );
}

function History({
  pending,
  history,
  onRetry,
}: {
  pending: Claim[];
  history: ReturnType<typeof useKidTransactions>;
  onRetry: () => void;
}) {
  const entries = history.data?.pages.flatMap((p) => p.items) ?? [];
  const more = !!history.hasNextPage;
  const total = pending.length + entries.length;
  return (
    <View className="gap-2">
      <Text weight="extrabold" accessibilityRole="header" className="text-lg">
        History
      </Text>
      {history.isPending ? (
        <Loading />
      ) : history.error ? (
        <ErrorState message={history.error.message} onRetry={onRetry} />
      ) : (
        <View className="overflow-hidden rounded-[18px] bg-white">
          {total === 0 ? (
            <Text className="px-3.5 py-4 text-[15px] text-muted">
              Nothing yet. Coins earned, spent, added and removed show up here.
            </Text>
          ) : null}
          {pending.map((claim, i) => (
            <Row
              key={claim.id}
              title={claim.prize_name}
              sub={`Prize claim, waiting · ${dayText(claim.requested_at)}`}
              amount={`${claim.cost} set aside`}
              color="text-gold-dark"
              last={!more && i === total - 1}
            />
          ))}
          {entries.map((entry, i) => (
            <Row
              key={entry.id}
              {...describe(entry)}
              amount={signedCoins(entry.amount)}
              color={entry.amount > 0 ? 'text-teal-dark' : 'text-ink'}
              last={!more && pending.length + i === total - 1}
            />
          ))}
          {more ? (
            <Button
              label="Show older"
              variant="ghost"
              className="h-12 rounded-none"
              loading={history.isFetchingNextPage}
              onPress={() => void history.fetchNextPage()}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

function Login({ kid }: { kid: Kid }) {
  const { household } = useSignedIn();
  const value = (text: string | null) =>
    text ? (
      <Text weight="extrabold" numberOfLines={1} className="shrink text-[15px]">
        {text}
      </Text>
    ) : (
      <Text weight="semibold" className="text-[15px] text-muted">
        None
      </Text>
    );
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2">
        <Text weight="extrabold" accessibilityRole="header" className="text-lg">
          Login
        </Text>
        {household.is_admin ? (
          <View className="rounded-lg bg-info-light px-2 py-0.5">
            <Text weight="extrabold" className="text-xs text-info">
              Admin
            </Text>
          </View>
        ) : null}
      </View>
      <View className="overflow-hidden rounded-[18px] bg-white">
        <View className="min-h-12 flex-row items-center gap-3 border-b border-divider px-3.5 py-3">
          <Text weight="bold" className="flex-1 text-[15px] text-muted">
            Username
          </Text>
          {value(kid.username)}
        </View>
        <View
          className={cn(
            'min-h-12 flex-row items-center gap-3 px-3.5 py-3',
            household.is_admin && 'border-b border-divider',
          )}>
          <Text weight="bold" className="flex-1 text-[15px] text-muted">
            Email
          </Text>
          {value(kid.email)}
        </View>
        {household.is_admin ? (
          <Link href={{ pathname: '/parent/kids/[kidId]/edit', params: { kidId: kid.id } }} asChild>
            <Pressable accessibilityRole="link" className="h-12 items-center justify-center active:opacity-70">
              <Text weight="extrabold" className="text-[15px] text-teal">
                Edit login
              </Text>
            </Pressable>
          </Link>
        ) : null}
      </View>
    </View>
  );
}

function AdjustSheet({ kid, direction, onClose }: { kid: Kid; direction: Direction | null; onClose: () => void }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [noteFocused, setNoteFocused] = useState(false);
  const remove = direction === 'remove';
  const count = Number(amount) || 0;
  const valid = count >= 1 && count <= 1_000_000 && note.trim().length >= 1 && note.trim().length <= 500;
  const after = kid.available + (remove ? -count : count);

  const clear = () => {
    setAmount('');
    setNote('');
  };

  const adjust = useMutation({
    mutationFn: () =>
      call(
        api.POST('/households/{household_id}/kids/{kid_id}/adjustments', {
          params: { path: { household_id: household.id, kid_id: kid.id } },
          body: { amount: remove ? -count : count, note: note.trim() },
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
      clear();
      onClose();
    },
  });
  const close = () => {
    clear();
    adjust.reset();
    onClose();
  };

  return (
    <Sheet
      visible={!!direction}
      title={remove ? `Remove coins from ${kid.display_name}` : `Add coins for ${kid.display_name}`}
      onClose={close}>
      <TextField
        label="Coins"
        value={amount}
        onChangeText={(text) => setAmount(text.replace(/\D/g, '').slice(0, 7))}
        inputMode="numeric"
        keyboardType="number-pad"
        placeholder="0"
        inputClassName="h-[60px] px-4 font-nunito-extrabold text-[28px]"
      />
      <View className="gap-1.5">
        <Text weight="extrabold" className="text-[15px]">
          Why?{' '}
          <Text weight="semibold" className="text-[15px] text-muted">
            {kid.display_name} sees this
          </Text>
        </Text>
        <TextInput
          accessibilityLabel={`Why? ${kid.display_name} sees this`}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={500}
          placeholderTextColor={colors.subtle}
          onFocus={() => setNoteFocused(true)}
          onBlur={() => setNoteFocused(false)}
          style={{ textAlignVertical: 'top' }}
          className={cn(
            'min-h-[72px] rounded-[14px] border-[1.5px] bg-white px-3.5 py-3 font-nunito text-base text-ink',
            noteFocused ? 'border-teal' : 'border-border',
          )}
        />
      </View>
      <Text className="text-sm leading-5 text-muted">
        {kid.display_name} would have {coins(after)} available.
        {remove ? ' Balances can go below zero.' : ''}
      </Text>
      {adjust.error ? <Notice text={adjust.error.message} /> : null}
      <View className="flex-row gap-2.5">
        <Button label="Cancel" variant="secondary" className="h-[52px] flex-1 rounded-[14px]" onPress={close} />
        <Button
          label={`${remove ? 'Remove' : 'Add'}${count ? ` ${count}` : ''}`}
          className="h-[52px] flex-[2] rounded-[14px]"
          disabled={!valid}
          loading={adjust.isPending}
          onPress={() => adjust.mutate()}
        />
      </View>
    </Sheet>
  );
}

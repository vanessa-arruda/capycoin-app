import { Link } from 'expo-router';
import { Bell, ChevronRight, Plus } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Coin } from '@/components/ui/coin';
import { IconButton } from '@/components/ui/icon-button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useUnreadCount } from '@/features/notifications/queries';
import { CoinHistory } from '@/features/parent/coin-history';
import { KidSpend } from '@/features/parent/kid-spend';
import { ParentHeader } from '@/features/parent/parent-header';
import {
  type Claim,
  type Kid,
  type Submission,
  useKids,
  usePendingClaims,
  usePendingSubmissions,
} from '@/features/parent/queries';
import {
  blockedText,
  claimCoinsText,
  type Decision,
  proofText,
  useReviewDecision,
} from '@/features/parent/review-actions';
import { cn } from '@/lib/cn';
import { spendable, when } from '@/lib/format';
import { useWide } from '@/lib/use-wide';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

type Item =
  | { kind: 'submission'; at: string; kidId: string; data: Submission }
  | { kind: 'claim'; at: string; kidId: string; data: Claim };

export default function ParentHome() {
  const submissions = usePendingSubmissions();
  const claims = usePendingClaims();
  const kids = useKids();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([submissions.refetch(), claims.refetch(), kids.refetch()]);
    setRefreshing(false);
  };

  const items: Item[] = [
    ...(submissions.data?.items ?? []).map((s) => ({
      kind: 'submission' as const,
      at: s.submitted_at,
      kidId: s.kid_id,
      data: s,
    })),
    ...(claims.data?.items ?? []).map((c) => ({ kind: 'claim' as const, at: c.requested_at, kidId: c.kid_id, data: c })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const kidsById = new Map((kids.data ?? []).map((k) => [k.id, k]));
  const error = submissions.error ?? claims.error;
  const wide = useWide();

  const reviewList = (
    <View className="gap-2.5">
      <View className="flex-row items-baseline gap-2">
        <Text weight="extrabold" accessibilityRole="header" className={wide ? 'text-[19px]' : 'text-[26px]'}>
          To review
        </Text>
        {items.length ? (
          <View className="rounded-[10px] bg-teal-light px-[9px] py-0.5">
            <Text weight="extrabold" className="text-[15px] text-teal-dark">
              {items.length}
            </Text>
          </View>
        ) : null}
      </View>
      {submissions.isPending || claims.isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => void refresh()} />
      ) : items.length === 0 ? (
        <EmptyState title="All caught up" text="New tasks and prize requests show up here." />
      ) : (
        items.map((item) => <ReviewCard key={item.data.id} item={item} kid={kidsById.get(item.kidId)} />)
      )}
    </View>
  );
  const kidsSection = (
    <KidsSection kids={kids.data} items={items} grid={wide} error={kids.error?.message} onRetry={() => void refresh()} />
  );

  if (wide) {
    return (
      <Screen tone="parent" className="max-w-[1160px] gap-6 px-10 pt-7" refreshing={refreshing} onRefresh={refresh}>
        <Greeting />
        <View className="flex-row items-start gap-5">
          <View className="min-w-[340px] flex-1">{reviewList}</View>
          <View className="min-w-[340px] flex-1">{kidsSection}</View>
        </View>
        <CoinHistory preview={8} table />
      </Screen>
    );
  }

  return (
    <Screen tone="parent" header={<ParentHeader />} className="gap-[22px]" refreshing={refreshing} onRefresh={refresh}>
      {reviewList}
      {kidsSection}
      <CoinHistory preview={5} table={false} />
    </Screen>
  );
}

function greeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** The wide layout's header: the date, a greeting, notifications and a new task. */
function Greeting() {
  const { user } = useSignedIn();
  const unread = useUnreadCount();
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <View className="flex-row flex-wrap items-center gap-3">
      <View className="min-w-[260px] flex-1">
        <Text weight="bold" className="text-sm text-muted">
          {date}
        </Text>
        <Text weight="extrabold" accessibilityRole="header" className="text-[30px]">
          {greeting()}, {user.display_name}
        </Text>
      </View>
      <Link href="/parent/notifications" asChild>
        <IconButton
          label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          icon={<Bell size={21} color={colors.ink.DEFAULT} strokeWidth={2} />}
          badge={unread}
          className="h-12 w-12 border-[1.5px] border-line"
        />
      </Link>
      <Link href="/parent/tasks/new" asChild>
        <Button label="New task" size="md" className="h-12" icon={<Plus size={18} color="#FFFFFF" strokeWidth={2.4} />} />
      </Link>
    </View>
  );
}

function ReviewCard({ item, kid }: { item: Item; kid: Kid | undefined }) {
  const decide = useReviewDecision();
  const [pending, setPending] = useState<Decision | null>(null);
  const isTask = item.kind === 'submission';
  const name = item.data.kid_display_name;
  const title = isTask ? `${name}: ${item.data.task_title}` : `${name} wants ${item.data.prize_name}`;
  const detail = isTask ? proofText(item.data) : claimCoinsText(item.data, kid);
  const blocked = isTask ? null : blockedText(kid);

  const run = (decision: Decision) => {
    setPending(decision);
    decide.mutate(
      { kind: item.kind, id: item.data.id, decision },
      // On success the card stays busy until the refreshed list drops it.
      { onError: () => setPending(null) },
    );
  };

  return (
    <View className="gap-3 rounded-[18px] bg-white p-3.5">
      <Link href={{ pathname: '/parent/review/[kind]/[id]', params: { kind: item.kind, id: item.data.id } }} asChild>
        <Pressable accessibilityRole="link" className="flex-row items-start gap-3 active:opacity-80">
          <Avatar id={item.kidId} name={name} size={40} />
          <View className="min-w-0 flex-1 gap-0.5">
            <Text weight="bold" className="text-[13px] text-muted">
              {isTask ? 'Task' : 'Prize'} · {when(item.at)}
            </Text>
            <Text weight="extrabold" className="leading-[21px]">
              {title}
            </Text>
            {detail ? <Text className="text-sm text-ink-2">{detail}</Text> : null}
          </View>
          <Text weight="extrabold" className={cn(isTask ? 'text-teal-dark' : 'text-gold-dark')}>
            {isTask ? `+${item.data.reward}` : item.data.cost}
          </Text>
        </Pressable>
      </Link>
      {blocked ? <Notice text={blocked} /> : null}
      {decide.error ? <Notice text={decide.error.message} /> : null}
      <View className="flex-row gap-2">
        <Button
          label="Deny"
          accessibilityLabel={`Deny: ${title}`}
          variant="secondary"
          size="md"
          className="flex-1"
          loading={pending === 'deny'}
          disabled={pending === 'approve'}
          onPress={() => run('deny')}
        />
        <Button
          label="Approve"
          accessibilityLabel={`Approve: ${title}`}
          size="md"
          className="flex-1"
          loading={pending === 'approve'}
          disabled={!!blocked || pending === 'deny'}
          onPress={() => run('approve')}
        />
      </View>
    </View>
  );
}

type KidsProps = { kids: Kid[] | undefined; items: Item[]; grid: boolean; error?: string; onRetry: () => void };

function KidsSection({ kids, items, grid, error, onRetry }: KidsProps) {
  return (
    <View className="gap-2.5">
      <Text weight="extrabold" accessibilityRole="header" className="text-[19px]">
        Kids
      </Text>
      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : !kids ? (
        <Loading />
      ) : grid ? (
        <View className="flex-row flex-wrap gap-3">
          {kids.map((kid) => (
            <KidCard key={kid.id} kid={kid} />
          ))}
        </View>
      ) : (
        <View className="rounded-[18px] bg-white">
          {kids.map((kid, i) => (
            <Fragment key={kid.id}>
              {i > 0 ? <View className="h-px bg-divider" /> : null}
              <KidRow kid={kid} toReview={items.filter((item) => item.kidId === kid.id).length} />
            </Fragment>
          ))}
        </View>
      )}
    </View>
  );
}

function kidLine(reserved: number, toReview: number): string {
  const parts = [];
  if (reserved) parts.push(`${reserved} set aside for prizes`);
  if (toReview) parts.push(`${toReview} to review`);
  return parts.join(' · ') || 'Nothing waiting';
}

function KidRow({ kid, toReview }: { kid: Kid; toReview: number }) {
  const spend = spendable(kid.available);
  return (
    <Link href={{ pathname: '/parent/kids/[kidId]', params: { kidId: kid.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${kid.display_name}, ${spend.amount} ${spend.label}, ${kidLine(kid.reserved, toReview)}`}
        className="min-h-12 flex-row items-center gap-3 px-3.5 py-3 active:opacity-80">
        <Avatar id={kid.id} name={kid.display_name} size={40} />
        <View className="flex-1">
          <Text weight="extrabold">{kid.display_name}</Text>
          <Text weight="semibold" className="text-[13px] text-muted">
            {kidLine(kid.reserved, toReview)}
          </Text>
        </View>
        <View className="items-end">
          <View className="flex-row items-center gap-1.5">
            <Coin size={18} />
            <Text weight="extrabold" className={cn('text-lg', spend.short && 'text-warn')}>
              {spend.amount}
            </Text>
          </View>
          <Text weight="bold" className={cn('text-xs', spend.short ? 'text-warn' : 'text-muted')}>
            {spend.label}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.chevron} strokeWidth={2.2} />
      </Pressable>
    </Link>
  );
}

function KidCard({ kid }: { kid: Kid }) {
  const spend = spendable(kid.available);
  return (
    <Link href={{ pathname: '/parent/kids/[kidId]', params: { kidId: kid.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${kid.display_name}, ${spend.amount} ${spend.label}, ${kid.reserved} set aside for prizes`}
        className="min-w-[150px] flex-1 basis-[150px] gap-2.5 rounded-[18px] border border-line bg-white p-4 active:opacity-80">
        <View className="flex-row items-center gap-2.5">
          <Avatar id={kid.id} name={kid.display_name} size={36} />
          <Text weight="extrabold">{kid.display_name}</Text>
        </View>
        <KidSpend kid={kid} />
      </Pressable>
    </Link>
  );
}

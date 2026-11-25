import { router } from 'expo-router';
import { Check, ClipboardCheck, Gift, RotateCcw } from 'lucide-react-native';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Coin } from '@/components/ui/coin';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/cn';
import { when } from '@/lib/format';
import { colors } from '@/theme/colors';

import { describe, type Described, type Notification } from './describe';
import { useMarkRead, useNotifications } from './queries';

const ICONS: Record<Described['icon'], { bg: string; node: React.ReactNode }> = {
  yes: { bg: colors.teal.DEFAULT, node: <Check size={22} color="#FFFFFF" strokeWidth={2.8} /> },
  'not-yet': {
    bg: colors.warn.light,
    node: <RotateCcw size={22} color={colors.warn.DEFAULT} strokeWidth={2.4} />,
  },
  coins: { bg: colors.gold.light, node: <Coin size={30} /> },
  task: { bg: colors.teal.light, node: <ClipboardCheck size={22} color={colors.teal.dark} strokeWidth={2.2} /> },
  prize: { bg: colors.gold.light, node: <Gift size={22} color={colors.gold.dark} strokeWidth={2.2} /> },
};

const AMOUNT_TONES = { plus: 'text-teal-dark', minus: 'text-warn', neutral: 'text-gold-dark' };

/** The notifications list, for kids and parents. */
export function NotificationScreen({ tone }: { tone: 'kid' | 'parent' }) {
  const list = useNotifications();
  const { one, all } = useMarkRead();
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const anyUnread = items.some((n) => !n.read_at);
  const home = tone === 'kid' ? '/kid' : '/parent';

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: tone === 'kid' ? colors.kid.bg : colors.parent.bg }}>
      <View className="w-full max-w-[640px] self-center px-3.5 pt-3">
        <BackHeader
          title={tone === 'kid' ? "What's new" : 'Notifications'}
          fallback={home}
          right={
            <Button
              label={tone === 'kid' ? 'Seen them all' : 'Mark all read'}
              variant="ghost"
              size="md"
              disabled={!anyUnread}
              className={cn(anyUnread ? 'bg-white' : 'bg-transparent')}
              onPress={() => all.mutate()}
            />
          }
        />
      </View>
      {list.isPending ? (
        <Loading />
      ) : list.error ? (
        <View className="w-full max-w-[640px] self-center p-4">
          <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.id}
          contentContainerClassName="w-full max-w-[640px] self-center gap-2.5 px-4 pb-6 pt-2"
          ListEmptyComponent={
            <EmptyState
              title="Nothing new yet"
              text={
                tone === 'kid'
                  ? 'When a parent checks a task or a prize, you see it here.'
                  : 'Finished tasks and prize requests show up here.'
              }
            />
          }
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()}
          refreshing={list.isRefetching}
          onRefresh={() => void list.refetch()}
          renderItem={({ item }) => (
            <NotificationRow
              notification={item}
              onPress={() => {
                if (!item.read_at) one.mutate(item.id);
                router.push(describe(item).href);
              }}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

function NotificationRow({ notification, onPress }: { notification: Notification; onPress: () => void }) {
  const d = describe(notification);
  const unread = !notification.read_at;
  const icon = ICONS[d.icon];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint={unread ? 'New' : undefined}
      onPress={onPress}
      className={cn(
        'min-h-12 flex-row items-start gap-3 rounded-[20px] p-3.5 active:opacity-80',
        unread ? 'bg-white shadow-sm' : 'bg-white/55',
      )}>
      <View className="h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: icon.bg }}>
        {icon.node}
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text weight="extrabold" className="text-[17px] leading-[22px]">
          {d.title}
        </Text>
        {d.note ? <Text className="text-[15px] leading-5 text-ink-2">“{d.note}”</Text> : null}
        <Text weight="semibold" className="text-[13px] text-muted">
          {when(notification.created_at)}
        </Text>
      </View>
      <View className="items-end gap-2">
        {d.amount ? (
          <Text weight="extrabold" className={cn('text-base', AMOUNT_TONES[d.amountTone])}>
            {d.amount}
          </Text>
        ) : null}
        {unread ? <View className="h-3 w-3 rounded-full bg-dot" /> : null}
      </View>
    </Pressable>
  );
}

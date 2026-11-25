import { Link } from 'expo-router';
import { Bell, Check, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Coin } from '@/components/ui/coin';
import { IconButton } from '@/components/ui/icon-button';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { EmptyState, ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { usePendingClaims, useKidTasks, useWallet } from '@/features/kid/queries';
import { type KidTask, repeatLabel, taskState } from '@/features/kid/task-labels';
import { useUnreadCount } from '@/features/notifications/queries';
import { cn } from '@/lib/cn';
import { coins } from '@/lib/format';
import { useSession, useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

export default function KidHome() {
  const { user } = useSignedIn();
  const { signOut } = useSession();
  const wallet = useWallet();
  const tasks = useKidTasks();
  const claims = usePendingClaims();
  const unread = useUnreadCount();
  const [menu, setMenu] = useState(false);

  const refresh = () => {
    void wallet.refetch();
    void tasks.refetch();
    void claims.refetch();
  };
  const list = tasks.data ?? [];
  const done = list.filter((t) => taskState(t) === 'done').length;
  const weekday = new Date().toLocaleDateString(undefined, { weekday: 'long' });

  return (
    <Screen className="gap-[22px] pt-5" refreshing={wallet.isRefetching} onRefresh={refresh}>
      <View className="flex-row items-center gap-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Your account" onPress={() => setMenu(true)}>
          <Avatar id={user.id} name={user.display_name} size={44} />
        </Pressable>
        <View className="flex-1">
          <Text weight="semibold" className="text-sm text-muted">
            {weekday}
          </Text>
          <Text weight="extrabold" accessibilityRole="header" className="text-[22px]">
            Hi, {user.display_name}
          </Text>
        </View>
        <Link href="/kid/notifications" asChild>
          <IconButton
            label={unread ? `Notifications, ${unread} new` : 'Notifications'}
            icon={<Bell size={22} color={colors.ink.DEFAULT} strokeWidth={2} />}
            badge={unread}
            className="h-12 w-12"
          />
        </Link>
      </View>

      {wallet.error ? (
        <ErrorState message={wallet.error.message} onRetry={refresh} />
      ) : (
        <View
          accessibilityLabel={wallet.data ? `You can spend ${wallet.data.available} coins` : undefined}
          className="gap-3.5 rounded-[28px] bg-teal px-[22px] pb-5 pt-[22px]">
          <Text weight="bold" className="text-[15px] text-[#CDEBE3]">
            You can spend
          </Text>
          <View className="flex-row items-center gap-3">
            <Coin size={44} />
            <Text weight="extrabold" className="text-[56px] leading-[60px] tracking-tight text-white">
              {wallet.data ? coins(wallet.data.available) : '…'}
            </Text>
            <Text weight="bold" className="self-end pb-2 text-lg text-[#CDEBE3]">
              coins
            </Text>
          </View>
          {wallet.data && wallet.data.reserved > 0 ? (
            <View className="flex-row items-center gap-2 rounded-[14px] bg-white/10 px-3 py-2.5">
              <Clock size={18} color="#FFFFFF" strokeWidth={2} />
              <Text weight="semibold" className="flex-1 text-sm text-white">
                {setAsideText(wallet.data.reserved, claims.data?.items.map((c) => c.prize_name) ?? [])}
              </Text>
            </View>
          ) : null}
        </View>
      )}

      <View className="gap-2.5">
        <View className="flex-row items-baseline justify-between">
          <Text weight="extrabold" accessibilityRole="header" className="text-[19px]">
            Today
          </Text>
          {list.length ? (
            <Text weight="semibold" className="text-sm text-muted">
              {done} of {list.length} done
            </Text>
          ) : null}
        </View>
        {tasks.isPending ? (
          <Loading />
        ) : tasks.error ? (
          <ErrorState message={tasks.error.message} onRetry={refresh} />
        ) : list.length === 0 ? (
          <EmptyState title="No tasks right now" text="When a parent adds a task for you, it shows up here." />
        ) : (
          list.map((task) => <TaskRow key={task.id} task={task} />)
        )}
      </View>

      <Sheet visible={menu} title={user.display_name} onClose={() => setMenu(false)}>
        <Button label="Log out" variant="secondary" onPress={() => void signOut()} />
      </Sheet>
    </Screen>
  );
}

function setAsideText(reserved: number, prizes: string[]): string {
  if (prizes.length === 1) return `${reserved} set aside for ${prizes[0]}, waiting for a parent`;
  return `${reserved} set aside for ${prizes.length || 'your'} prizes, waiting for a parent`;
}

function TaskRow({ task }: { task: KidTask }) {
  const state = taskState(task);
  const review = task.submission;

  if (state === 'done') {
    return (
      <View className="flex-row items-center gap-3 rounded-[20px] bg-white px-4 py-3.5 opacity-85">
        <View className="flex-1 gap-0.5">
          <Text weight="extrabold" className="text-[17px] text-muted line-through">
            {task.title}
          </Text>
          <Text weight="semibold" className="text-[13px] text-muted">
            {review?.review_note
              ? `${review.reviewed_by_name ?? 'A parent'}: ${review.review_note}`
              : 'Done, the coins are yours'}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Check size={18} color={colors.teal.DEFAULT} strokeWidth={2.6} />
          <Text weight="extrabold" className="text-sm text-teal">
            +{task.reward}
          </Text>
        </View>
      </View>
    );
  }

  if (state === 'waiting') {
    return (
      <Link href={`/kid/tasks/${task.id}`} asChild>
        <Pressable
          accessibilityRole="link"
          className="flex-row items-center gap-3 rounded-[20px] bg-white px-4 py-3.5 active:opacity-80">
          <View className="flex-1 gap-0.5">
            <Text weight="extrabold" className="text-[17px]">
              {task.title}
            </Text>
            <Text weight="semibold" className="text-[13px] text-muted">
              {repeatLabel(task)}
            </Text>
          </View>
          <View className="rounded-[10px] bg-warn-light px-2.5 py-1.5">
            <Text weight="extrabold" className="text-[13px] text-warn-text">
              Waiting for a parent
            </Text>
          </View>
        </Pressable>
      </Link>
    );
  }

  return (
    <Link href={`/kid/tasks/${task.id}`} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${task.title}, ${task.reward} coins. I did it`}
        className="min-h-12 flex-row items-center gap-3 rounded-[20px] bg-white py-3.5 pl-4 pr-3.5 active:opacity-80">
        <View className="flex-1 gap-0.5">
          <Text weight="extrabold" className="text-[17px]">
            {task.title}
          </Text>
          <Text weight="semibold" className={cn('text-[13px]', state === 'not-yet' ? 'text-warn' : 'text-muted')}>
            {state === 'not-yet'
              ? `Not yet${review?.review_note ? `: ${review.review_note}` : '. Try again!'}`
              : repeatLabel(task)}
          </Text>
        </View>
        <View className="rounded-[10px] bg-gold-light px-2 py-1">
          <Text weight="extrabold" className="text-[15px] text-gold-dark">
            +{task.reward}
          </Text>
        </View>
        <View className="h-11 justify-center rounded-[14px] bg-teal px-4">
          <Text weight="extrabold" className="text-[15px] text-white">
            {state === 'not-yet' ? 'Try again' : 'I did it'}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

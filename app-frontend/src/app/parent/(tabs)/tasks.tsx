import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api, call } from '@/api/client';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { ManageList, ManageRow, ManageScreen, type Show } from '@/features/parent/manage-list';
import {
  type Kid,
  parentKeys,
  type Task,
  useKids,
  usePendingSubmissions,
  useTasks,
} from '@/features/parent/queries';
import { taskMeta } from '@/features/parent/task-labels';
import { useSignedIn } from '@/session/session';

export default function ParentTasks() {
  const { household } = useSignedIn();
  const active = useTasks(false);
  const archived = useTasks(true);
  const kids = useKids();
  const [show, setShow] = useState<Show>('active');
  const [openId, setOpenId] = useState<string | null>(null);

  const activeItems = active.data?.pages.flatMap((page) => page.items) ?? [];
  const archivedItems = archived.data?.pages.flatMap((page) => page.items) ?? [];
  const query = show === 'active' ? active : archived;
  const items = show === 'active' ? activeItems : archivedItems;
  const open = [...activeItems, ...archivedItems].find((task) => task.id === openId) ?? null;
  const kidsOf = (task: Task) =>
    task.kid_ids.map((id) => kids.data?.find((kid) => kid.id === id)).filter((kid): kid is Kid => !!kid);

  const refresh = () => {
    void active.refetch();
    void archived.refetch();
    void kids.refetch();
  };

  return (
    <ManageScreen
      heading="Tasks"
      newLabel="New task"
      onNew={() => router.push('/parent/tasks/new')}
      show={show}
      onShow={setShow}
      active={{ count: activeItems.length, hasNextPage: active.hasNextPage }}
      archived={{ count: archivedItems.length, hasNextPage: archived.hasNextPage }}
      refreshing={active.isRefetching || archived.isRefetching}
      onRefresh={refresh}
      sheet={
        <TaskSheet task={open} kids={open ? kidsOf(open) : []} onClose={() => setOpenId(null)} />
      }>
      <ManageList
        query={{ ...query, items }}
        empty={
          show === 'active'
            ? { title: 'No tasks yet', text: 'Add a task for your kids to earn coins.' }
            : { title: 'Nothing archived' }
        }
        renderRow={(task) => {
          const taskKids = kidsOf(task);
          const meta = taskMeta(task, household.timezone);
          return (
            <ManageRow
              title={task.title}
              meta={meta}
              muted={!!task.archived_at}
              label={`${task.title}, ${meta}, ${names(taskKids)}, ${task.reward} coins`}
              onPress={() => setOpenId(task.id)}
              right={
                <>
                  <KidStack kids={taskKids} />
                  <Reward amount={task.reward} />
                </>
              }
            />
          );
        }}
      />
    </ManageScreen>
  );
}

const names = (kids: Kid[]) => kids.map((kid) => kid.display_name).join(', ');

function KidStack({ kids }: { kids: Kid[] }) {
  return (
    <View className="flex-row pl-1.5">
      {kids.map((kid) => (
        <View key={kid.id} className="-ml-1.5 rounded-full border-2 border-white">
          <Avatar id={kid.id} name={kid.display_name} size={24} />
        </View>
      ))}
    </View>
  );
}

function Reward({ amount }: { amount: number }) {
  return (
    <View className="rounded-[10px] bg-gold-light px-[9px] py-1">
      <Text weight="extrabold" className="text-[15px] text-gold-dark">
        +{amount}
      </Text>
    </View>
  );
}

function TaskSheet({ task, kids, onClose }: { task: Task | null; kids: Kid[]; onClose: () => void }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const submissions = usePendingSubmissions();
  const [confirming, setConfirming] = useState(false);

  const archive = useMutation({
    mutationFn: (taskId: string) =>
      call(
        api.DELETE('/households/{household_id}/tasks/{task_id}', {
          params: { path: { household_id: household.id, task_id: taskId } },
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
      close();
    },
  });

  const close = () => {
    setConfirming(false);
    archive.reset();
    onClose();
  };

  const waiting = task ? (submissions.data?.items.filter((s) => s.task_id === task.id).length ?? 0) : 0;

  return (
    <Sheet visible={!!task} title={task?.title ?? ''} onClose={close}>
      {task ? (
        <>
          <Text weight="semibold" className="-mt-3 text-sm text-muted">
            {taskMeta(task, household.timezone)}
            {kids.length ? ` · ${names(kids)}` : ''}
          </Text>
          <View className="flex-row gap-2.5">
            <View className="flex-1 rounded-[14px] bg-gold-light px-3 py-2.5">
              <Text weight="bold" className="text-xs text-gold-text">
                Reward
              </Text>
              <Text weight="extrabold" className="text-[19px] text-gold-text">
                +{task.reward}
              </Text>
            </View>
            <View className="flex-1 rounded-[14px] bg-parent-bg px-3 py-2.5">
              <Text weight="bold" className="text-xs text-muted">
                Waiting for review
              </Text>
              <Text weight="extrabold" className="text-[19px]">
                {submissions.data ? waiting : '…'}
              </Text>
            </View>
          </View>
          {task.archived_at ? null : confirming ? (
            <View className="gap-2">
              <Text weight="bold" className="text-[15px]">
                Archive {task.title}? Kids stop seeing it, and it cannot be brought back.
              </Text>
              {archive.error ? <Notice text={archive.error.message} /> : null}
              <View className="flex-row gap-2.5">
                <Button label="Keep it" variant="secondary" className="flex-1" onPress={() => setConfirming(false)} />
                <Button
                  label="Archive"
                  variant="danger"
                  className="flex-1"
                  loading={archive.isPending}
                  onPress={() => archive.mutate(task.id)}
                />
              </View>
            </View>
          ) : (
            <View className="gap-2">
              <Button
                label="Edit task"
                onPress={() => {
                  close();
                  router.push({ pathname: '/parent/tasks/[taskId]', params: { taskId: task.id } });
                }}
              />
              <Button label="Archive task" variant="secondary" onPress={() => setConfirming(true)} />
              <Text className="text-[13px] leading-5 text-muted">
                Archiving hides it from kids. It cannot be changed or brought back afterwards.
              </Text>
            </View>
          )}
        </>
      ) : null}
    </Sheet>
  );
}

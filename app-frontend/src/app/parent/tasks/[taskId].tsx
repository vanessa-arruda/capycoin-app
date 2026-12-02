import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { api, call, type Schemas } from '@/api/client';
import { BackHeader } from '@/components/ui/back-header';
import { Coin } from '@/components/ui/coin';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { parentKeys, type Task, useKids, useTask } from '@/features/parent/queries';
import { TaskForm, type TaskFormValues } from '@/features/parent/task-form';
import { dayIn, taskMeta } from '@/features/parent/task-labels';
import { calendarDay } from '@/lib/format';
import { useSignedIn } from '@/session/session';

export default function EditTask() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const task = useTask(taskId);
  const header = <BackHeader title="Edit task" fallback="/parent/tasks" close />;

  if (task.isPending) {
    return (
      <Screen tone="parent" header={header}>
        <Loading />
      </Screen>
    );
  }
  if (task.error) {
    return (
      <Screen tone="parent" header={header}>
        <ErrorState message={task.error.message} onRetry={() => void task.refetch()} />
      </Screen>
    );
  }
  if (task.data.archived_at) return <ArchivedTask task={task.data} header={header} />;
  return <EditForm key={task.data.updated_at} task={task.data} header={header} />;
}

function toValues(task: Task, timeZone: string): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? '',
    reward: task.reward,
    recurrence: task.recurrence,
    startsOn: task.starts_on,
    dueOn: task.due_at ? dayIn(task.due_at, timeZone) : '',
    kidIds: task.kid_ids,
  };
}

function changes(before: TaskFormValues, after: TaskFormValues): Schemas['TaskUpdate'] {
  const body: Schemas['TaskUpdate'] = {};
  if (after.title !== before.title) body.title = after.title;
  if (after.description !== before.description) body.description = after.description || null;
  if (after.reward !== before.reward) body.reward = after.reward;
  if (after.recurrence !== before.recurrence) body.recurrence = after.recurrence;
  if (after.startsOn !== before.startsOn) body.starts_on = after.startsOn;
  if (after.dueOn !== before.dueOn) body.due_on = after.dueOn || null;
  const sameKids =
    after.kidIds.length === before.kidIds.length && after.kidIds.every((id) => before.kidIds.includes(id));
  if (!sameKids) body.kid_ids = after.kidIds;
  return body;
}

function EditForm({ task, header }: { task: Task; header: ReactNode }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const initial = toValues(task, household.timezone);

  const save = useMutation({
    mutationFn: async (values: TaskFormValues) => {
      const body = changes(initial, values);
      if (Object.keys(body).length === 0) return;
      await call(
        api.PATCH('/households/{household_id}/tasks/{task_id}', {
          params: { path: { household_id: household.id, task_id: task.id } },
          body,
        }),
      );
      await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
    },
    onSuccess: () => {
      if (router.canGoBack()) router.back();
      else router.replace('/parent/tasks');
    },
  });

  return (
    <TaskForm
      header={header}
      initial={initial}
      mode="edit"
      onSubmit={save.mutateAsync}
      pending={save.isPending}
      error={save.error}
    />
  );
}

function ArchivedTask({ task, header }: { task: Task; header: ReactNode }) {
  const { household } = useSignedIn();
  const kids = useKids();
  const names = task.kid_ids
    .map((id) => kids.data?.find((kid) => kid.id === id)?.display_name)
    .filter(Boolean)
    .join(', ');
  return (
    <Screen tone="parent" header={header}>
      <Notice text="Archived tasks cannot be changed." />
      <View className="gap-2">
        <Text weight="extrabold" accessibilityRole="header" className="text-[26px] leading-8 text-muted">
          {task.title}
        </Text>
        <Text weight="semibold" className="text-sm text-muted">
          {taskMeta(task, household.timezone)}
        </Text>
        {task.description ? <Text className="leading-6 text-ink-2">{task.description}</Text> : null}
      </View>
      <View className="rounded-[18px] bg-white">
        <Row label="Reward">
          <View className="flex-row items-center gap-1.5">
            <Coin size={18} />
            <Text weight="extrabold" className="text-gold-dark">
              +{task.reward}
            </Text>
          </View>
        </Row>
        <Row label="Started">
          <Text weight="bold">{calendarDay(task.starts_on)}</Text>
        </Row>
        <Row label="Kids" last>
          <Text weight="bold" className="flex-1 text-right">
            {names || '…'}
          </Text>
        </Row>
      </View>
    </Screen>
  );
}

function Row({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <View className={`min-h-[52px] flex-row items-center gap-3 px-4 py-3 ${last ? '' : 'border-b border-divider'}`}>
      <Text weight="semibold" className="text-[15px] text-muted">
        {label}
      </Text>
      <View className="flex-1 items-end">{children}</View>
    </View>
  );
}

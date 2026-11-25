import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { api, call } from '@/api/client';
import { BackHeader } from '@/components/ui/back-header';
import { parentKeys } from '@/features/parent/queries';
import { TaskForm, type TaskFormValues } from '@/features/parent/task-form';
import { dayIn } from '@/features/parent/task-labels';
import { useSignedIn } from '@/session/session';

export default function NewTask() {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [initial] = useState<TaskFormValues>(() => ({
    title: '',
    description: '',
    reward: 10,
    recurrence: 'none',
    startsOn: dayIn(new Date(), household.timezone),
    dueOn: '',
    kidIds: [],
  }));

  const create = useMutation({
    mutationFn: (values: TaskFormValues) =>
      call(
        api.POST('/households/{household_id}/tasks', {
          params: { path: { household_id: household.id } },
          body: {
            title: values.title,
            description: values.description || null,
            reward: values.reward,
            recurrence: values.recurrence,
            starts_on: values.startsOn,
            due_on: values.dueOn || null,
            kid_ids: values.kidIds,
          },
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
      if (router.canGoBack()) router.back();
      else router.replace('/parent/tasks');
    },
  });

  return (
    <TaskForm
      header={<BackHeader title="New task" fallback="/parent/tasks" close />}
      initial={initial}
      mode="new"
      onSubmit={create.mutateAsync}
      pending={create.isPending}
      error={create.error}
    />
  );
}

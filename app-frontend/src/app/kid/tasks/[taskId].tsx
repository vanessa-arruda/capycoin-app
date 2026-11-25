import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, Check, Clock, X } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { api, call } from '@/api/client';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Coin } from '@/components/ui/coin';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { kidKeys, useKidTask } from '@/features/kid/queries';
import { type KidTask, repeatLabel, taskState } from '@/features/kid/task-labels';
import { type Photo, photoFormValue, pickPhoto } from '@/features/photos/pick-photo';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

export default function KidTaskScreen() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const task = useKidTask(taskId);
  const [sent, setSent] = useState<number | null>(null);
  const header = <BackHeader fallback="/kid" />;

  if (sent !== null) return <Sent reward={sent} />;
  if (task.isPending) return <Screen header={header}><Loading /></Screen>;
  if (task.error) {
    return (
      <Screen header={header}>
        <ErrorState message={task.error.message} onRetry={() => void task.refetch()} />
      </Screen>
    );
  }
  const state = taskState(task.data);
  if (state === 'waiting' || state === 'done') {
    return (
      <Screen header={header}>
        <TaskIntro task={task.data} />
        <Status task={task.data} />
      </Screen>
    );
  }
  return <SubmitForm task={task.data} onSent={() => setSent(task.data.reward)} />;
}

function TaskIntro({ task }: { task: KidTask }) {
  return (
    <>
      <View className="gap-2.5">
        <View className="self-start rounded-[10px] bg-teal-light px-2.5 py-1">
          <Text weight="extrabold" className="text-[13px] text-teal-dark">
            {repeatLabel(task)}
          </Text>
        </View>
        <Text weight="extrabold" accessibilityRole="header" className="text-[30px] leading-9 tracking-tight">
          {task.title}
        </Text>
        {task.description ? <Text className="leading-6 text-ink-2">{task.description}</Text> : null}
      </View>
      <View className="flex-row items-center gap-3 rounded-[22px] bg-gold-light px-[18px] py-4">
        <Coin size={40} />
        <View>
          <Text weight="extrabold" className="text-[28px] leading-8 text-gold-text">
            +{task.reward} coins
          </Text>
          <Text weight="semibold" className="text-sm text-gold-dark">
            when a parent says it's done
          </Text>
        </View>
      </View>
    </>
  );
}

function Status({ task }: { task: KidTask }) {
  const done = taskState(task) === 'done';
  const review = task.submission;
  return (
    <View className="flex-row items-start gap-3 rounded-[20px] bg-white p-4">
      <View
        className="h-11 w-11 items-center justify-center rounded-full"
        style={{ backgroundColor: done ? colors.teal.DEFAULT : colors.warn.light }}>
        {done ? (
          <Check size={22} color="#FFFFFF" strokeWidth={2.8} />
        ) : (
          <Clock size={22} color={colors.warn.DEFAULT} strokeWidth={2.2} />
        )}
      </View>
      <View className="flex-1 gap-1">
        <Text weight="extrabold" className="text-[17px]">
          {done ? 'Done! The coins are yours.' : 'Waiting for a parent to check it'}
        </Text>
        {done && review?.review_note ? (
          <Text className="text-[15px] text-ink-2">
            {review.reviewed_by_name ?? 'A parent'}: “{review.review_note}”
          </Text>
        ) : null}
        {!done && review?.note ? <Text className="text-[15px] text-ink-2">You wrote: “{review.note}”</Text> : null}
      </View>
    </View>
  );
}

function SubmitForm({ task, onSent }: { task: KidTask; onSent: () => void }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [note, setNote] = useState('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const review = task.submission;

  const choose = async () => {
    setPhotoError(null);
    try {
      const picked = await pickPhoto('camera');
      if (picked) setPhoto(picked);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Could not add the photo.');
    }
  };

  const send = useMutation({
    mutationFn: async () => {
      const fields: { note?: string; photo?: Blob } = {};
      if (note.trim()) fields.note = note.trim();
      if (photo) fields.photo = await photoFormValue(photo);
      return call(
        api.POST('/households/{household_id}/me/tasks/{task_id}/submissions', {
          params: { path: { household_id: household.id, task_id: task.id } },
          body: fields as { note?: string; photo?: string },
          bodySerializer: (body) => {
            const form = new FormData();
            for (const [key, value] of Object.entries(body ?? {})) form.append(key, value as Blob | string);
            return form;
          },
        }),
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kidKeys.tasks(household.id) });
      onSent();
    },
  });

  return (
    <Screen
      header={<BackHeader fallback="/kid" />}
      footer={<Button label="I did it, check it" loading={send.isPending} onPress={() => send.mutate()} />}>
      <TaskIntro task={task} />
      {review?.status === 'denied' ? (
        <Notice
          text={`Not yet. ${review.reviewed_by_name ?? 'A parent'}: ${review.review_note ?? 'Try again!'}`}
        />
      ) : null}

      <View className="gap-2">
        <Text weight="extrabold" className="text-[15px]">
          Show it{' '}
          <Text weight="semibold" className="text-[15px] text-muted">
            (optional)
          </Text>
        </Text>
        {photo ? (
          <View>
            <Image
              source={{ uri: photo.uri }}
              accessibilityLabel="Your photo"
              style={{ width: '100%', height: 220, borderRadius: 22 }}
              contentFit="cover"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove the photo"
              onPress={() => setPhoto(null)}
              className="absolute right-2.5 top-2.5 h-11 w-11 items-center justify-center rounded-full bg-white">
              <X size={20} color={colors.ink.DEFAULT} strokeWidth={2.2} />
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => void choose()}
            className="h-[148px] items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-[#9EB3AC] bg-white active:opacity-80">
            <Camera size={34} color={colors.teal.DEFAULT} strokeWidth={2} />
            <Text weight="extrabold" className="text-teal">
              {Platform.OS === 'web' ? 'Add a photo' : 'Take a photo'}
            </Text>
          </Pressable>
        )}
        {photoError ? <Notice text={photoError} /> : null}
      </View>

      <TextField
        label="Anything to tell your parents?"
        optional
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={500}
      />
      {send.error ? <Notice text={send.error.message} /> : null}
    </Screen>
  );
}

function Sent({ reward }: { reward: number }) {
  return (
    <Screen
      scroll={false}
      className="flex-1 items-center justify-center gap-4 px-8"
      footer={<Button label="Back to my tasks" onPress={() => router.replace('/kid')} />}>
      <View className="h-[120px] w-[120px] items-center justify-center rounded-full bg-teal-light">
        <Check size={64} color={colors.teal.DEFAULT} strokeWidth={2.4} />
      </View>
      <Text weight="extrabold" accessibilityRole="header" className="text-[28px]">
        Sent!
      </Text>
      <Text className="text-center text-[17px] leading-6 text-ink-2">
        A parent will check it. When they say yes,{' '}
        <Text weight="extrabold" className="text-[17px] text-gold-text">
          {reward} coins
        </Text>{' '}
        go into your wallet.
      </Text>
    </Screen>
  );
}

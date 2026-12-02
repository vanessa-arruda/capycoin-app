import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import type { Schemas } from '@/api/client';
import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { KidChip } from '@/components/ui/kid-chip';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Segmented } from '@/components/ui/segmented';
import { ErrorState, Loading } from '@/components/ui/states';
import { CoinStepper } from '@/components/ui/stepper';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useSignedIn } from '@/session/session';

import { useKids } from './queries';
import { possessive } from './task-labels';

export type TaskFormValues = {
  title: string;
  description: string;
  reward: number;
  recurrence: Schemas['Recurrence'];
  startsOn: string;
  // '' for none.
  dueOn: string;
  kidIds: string[];
};

type Props = {
  header: ReactNode;
  initial: TaskFormValues;
  mode: 'new' | 'edit';
  onSubmit: (values: TaskFormValues) => Promise<unknown>;
  pending: boolean;
  error: Error | null;
};

const REPEATS: { value: Schemas['Recurrence']; label: string }[] = [
  { value: 'none', label: 'Once' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function validate(values: TaskFormValues) {
  const errors: { title?: string; startsOn?: string; dueOn?: string; kids?: string } = {};
  if (!values.title.trim()) errors.title = 'Say what needs doing.';
  if (!DAY.test(values.startsOn)) errors.startsOn = 'Pick a start day.';
  if (values.dueOn && !DAY.test(values.dueOn)) errors.dueOn = 'Use a day like 2026-11-30.';
  else if (values.dueOn && DAY.test(values.startsOn) && values.dueOn < values.startsOn) {
    errors.dueOn = 'Pick a day on or after the start.';
  }
  if (values.kidIds.length === 0) errors.kids = 'Pick at least one kid.';
  return errors;
}

function submitLabel(mode: Props['mode'], kids: number) {
  if (mode === 'edit') return 'Save changes';
  if (kids === 0) return 'Pick at least one kid';
  return kids === 1 ? 'Create task for 1 kid' : `Create task for ${kids} kids`;
}

/** The new task and edit task form, as a full screen with the save button at the bottom. */
export function TaskForm({ header, initial, mode, onSubmit, pending, error }: Props) {
  const { household } = useSignedIn();
  const kids = useKids();
  const [values, setValues] = useState(initial);
  const [tried, setTried] = useState(false);
  const set = <K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const errors = validate(values);
  // The date order is shown as soon as both days are there; the rest after a first try.
  const shown = tried ? errors : { dueOn: errors.dueOn && values.dueOn.length === 10 ? errors.dueOn : undefined };

  const submit = () => {
    setTried(true);
    if (Object.keys(errors).length > 0) return;
    void onSubmit({ ...values, title: values.title.trim(), description: values.description.trim() }).catch(
      () => {},
    );
  };

  const toggleKid = (id: string) =>
    set('kidIds', values.kidIds.includes(id) ? values.kidIds.filter((k) => k !== id) : [...values.kidIds, id]);

  const footer = (
    <View className="gap-3">
      {error ? <Notice text={error.message} /> : null}
      <Button
        label={submitLabel(mode, values.kidIds.length)}
        disabled={mode === 'new' && values.kidIds.length === 0}
        loading={pending}
        onPress={submit}
      />
    </View>
  );

  return (
    <Screen tone="parent" header={header} footer={footer} className="gap-[18px] pt-2.5">
      <TextField
        label="What needs doing?"
        value={values.title}
        onChangeText={(text) => set('title', text)}
        maxLength={200}
        error={shown.title}
      />
      <TextField
        label="Details"
        optional
        multiline
        value={values.description}
        onChangeText={(text) => set('description', text)}
        maxLength={2000}
        inputClassName="text-base"
      />
      <CoinStepper label="Reward" value={values.reward} onChange={(n) => set('reward', n)} step={5} min={1} />
      <View className="gap-1.5">
        <Text weight="extrabold" className="text-[15px]">
          Repeat
        </Text>
        <Segmented
          label="Repeat"
          options={REPEATS}
          value={values.recurrence}
          onChange={(value) => set('recurrence', value)}
        />
      </View>
      <View className="flex-row gap-2.5">
        <View className="flex-1">
          <DateField
            label="Starts"
            value={values.startsOn}
            onChange={(day) => set('startsOn', day)}
            error={shown.startsOn}
          />
        </View>
        <View className="flex-1">
          <DateField
            label={values.recurrence === 'none' ? 'Due' : 'Stop on'}
            optional
            value={values.dueOn}
            onChange={(day) => set('dueOn', day)}
            error={shown.dueOn}
          />
        </View>
      </View>
      <View className="gap-2">
        <Text weight="extrabold" className="text-[15px]">
          Who does it?
        </Text>
        {kids.isPending ? (
          <Loading className="p-2" />
        ) : kids.error ? (
          <ErrorState message={kids.error.message} onRetry={() => void kids.refetch()} />
        ) : kids.data.length === 0 ? (
          <Text className="text-[15px] text-muted">Add a kid to the household first.</Text>
        ) : (
          <View accessibilityRole="list" className="flex-row flex-wrap gap-2">
            {kids.data.map((kid) => (
              <KidChip
                key={kid.id}
                id={kid.id}
                name={kid.display_name}
                selected={values.kidIds.includes(kid.id)}
                onPress={() => toggleKid(kid.id)}
              />
            ))}
          </View>
        )}
        {shown.kids ? (
          <Text weight="bold" className="text-sm text-warn" accessibilityLiveRegion="polite">
            {shown.kids}
          </Text>
        ) : null}
      </View>
      <Text className="text-[13px] leading-5 text-muted">
        Days follow {possessive(household.name)} time zone, {household.timezone}.
      </Text>
    </Screen>
  );
}

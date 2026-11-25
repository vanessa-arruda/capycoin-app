import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import {
  type Claim,
  type Submission,
  useClaim,
  useKids,
  useMembers,
  useSubmission,
} from '@/features/parent/queries';
import { blockedText, claimCoinsText, type Decision, type ReviewKind, useReviewDecision } from '@/features/parent/review-actions';
import { SubmissionPhoto } from '@/features/parent/submission-photo';
import { calendarDay, when } from '@/lib/format';
import { colors } from '@/theme/colors';

const header = <BackHeader fallback="/parent" />;

export default function ReviewScreen() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  if (kind === 'submission') return <SubmissionReview id={id} />;
  if (kind === 'claim') return <ClaimReview id={id} />;
  return (
    <Screen tone="parent" header={header}>
      <ErrorState message="This page does not exist." />
    </Screen>
  );
}

function lowerDay(text: string): string {
  return text.replace(/^(Today|Yesterday)/, (word) => word.toLowerCase());
}

function SubmissionReview({ id }: { id: string }) {
  const query = useSubmission(id);
  if (!query.data) return <QueryState error={query.error?.message} onRetry={() => void query.refetch()} />;
  const s = query.data;
  const kid = s.kid_display_name;
  return (
    <Review
      kind="submission"
      item={s}
      kidName={kid}
      approveLabel={`Approve +${s.reward}`}
      doneText={(decision, note) =>
        decision === 'approve'
          ? `${s.reward} coins are in ${kid}'s wallet.${note ? ` ${kid} gets your note too.` : ''}`
          : note
            ? `${kid} gets your note, so it is clear what to fix.`
            : `${kid} can try again.`
      }>
      <Title
        kidId={s.kid_id}
        kidName={kid}
        title={s.task_title}
        line={`${kid} · sent ${lowerDay(when(s.submitted_at))} · for ${calendarDay(s.period_start)}`}
      />
      {s.has_photo ? <SubmissionPhoto submissionId={s.id} kidName={kid} /> : null}
      {s.note ? (
        <View className="gap-1 rounded-2xl bg-white px-3.5 py-3">
          <Text weight="bold" className="text-[13px] text-muted">
            {kid} wrote
          </Text>
          <Text className="leading-6">{s.note}</Text>
        </View>
      ) : null}
      <GoldBox label={s.status === 'approved' ? 'Reward' : 'Reward if approved'} amount={`+${s.reward}`} />
    </Review>
  );
}

function ClaimReview({ id }: { id: string }) {
  const query = useClaim(id);
  const kids = useKids();
  if (!query.data) return <QueryState error={query.error?.message} onRetry={() => void query.refetch()} />;
  const c = query.data;
  const kidName = c.kid_display_name;
  const kid = kids.data?.find((k) => k.id === c.kid_id);
  const pending = c.status === 'pending';
  const blocked = pending ? blockedText(kid) : null;
  return (
    <Review
      kind="claim"
      item={c}
      kidName={kidName}
      approveLabel="Approve"
      blocked={!!blocked}
      doneText={(decision, note) =>
        (decision === 'approve'
          ? `${c.cost} coins paid for ${c.prize_name}.`
          : `The ${c.cost} coins are back in ${kidName}'s wallet.`) + (note ? ` ${kidName} gets your note too.` : '')
      }>
      <Title
        kidId={c.kid_id}
        kidName={kidName}
        title={c.prize_name}
        line={`${kidName} · asked ${lowerDay(when(c.requested_at))}`}
      />
      <GoldBox label="It costs" amount={String(c.cost)} />
      {pending && kid ? (
        <Text weight="semibold" className="px-1 text-[15px] text-ink-2">
          {claimCoinsText(c, kid)}.
        </Text>
      ) : null}
      {blocked ? <Notice text={blocked} /> : null}
    </Review>
  );
}

function QueryState({ error, onRetry }: { error?: string; onRetry: () => void }) {
  return (
    <Screen tone="parent" header={header}>
      {error ? <ErrorState message={error} onRetry={onRetry} /> : <Loading />}
    </Screen>
  );
}

function Title({ kidId, kidName, title, line }: { kidId: string; kidName: string; title: string; line: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <Avatar id={kidId} name={kidName} size={44} />
      <View className="flex-1">
        <Text weight="extrabold" accessibilityRole="header" className="text-[22px] leading-7">
          {title}
        </Text>
        <Text weight="semibold" className="text-sm text-muted">
          {line}
        </Text>
      </View>
    </View>
  );
}

function GoldBox({ label, amount }: { label: string; amount: string }) {
  return (
    <View className="flex-row items-center justify-between rounded-2xl bg-gold-light px-3.5 py-3">
      <Text weight="bold" className="text-[15px] text-gold-dark">
        {label}
      </Text>
      <Text weight="extrabold" className="text-xl text-gold-text">
        {amount}
      </Text>
    </View>
  );
}

type ReviewProps = {
  kind: ReviewKind;
  item: Submission | Claim;
  kidName: string;
  approveLabel: string;
  blocked?: boolean;
  doneText: (decision: Decision, note: boolean) => string;
  children: ReactNode;
};

function Review({ kind, item, kidName, approveLabel, blocked, doneText, children }: ReviewProps) {
  const decide = useReviewDecision();
  const [note, setNote] = useState('');
  const [result, setResult] = useState<Decision | null>(null);

  if (result) return <Done decision={result} text={doneText(result, !!note.trim())} />;

  const run = (decision: Decision) =>
    decide.mutate({ kind, id: item.id, decision, note }, { onSuccess: () => setResult(decision) });

  if (item.status !== 'pending') {
    return (
      <Screen tone="parent" header={header} className="gap-4">
        {children}
        <Outcome item={item} />
      </Screen>
    );
  }

  const busy = decide.isPending ? decide.variables.decision : null;
  return (
    <Screen
      tone="parent"
      header={header}
      className="gap-4"
      footer={
        <View className="flex-row gap-2.5">
          <Button
            label="Deny"
            variant="secondary"
            className="flex-1"
            loading={busy === 'deny'}
            disabled={busy === 'approve'}
            onPress={() => run('deny')}
          />
          <Button
            label={approveLabel}
            className="flex-[2]"
            loading={busy === 'approve'}
            disabled={blocked || busy === 'deny'}
            onPress={() => run('approve')}
          />
        </View>
      }>
      {children}
      <TextField
        label={`Note for ${kidName}`}
        optional
        value={note}
        onChangeText={setNote}
        placeholder={`${kidName} sees this with your answer`}
        multiline
        maxLength={500}
      />
      {decide.error ? <Notice text={decide.error.message} /> : null}
    </Screen>
  );
}

function Outcome({ item }: { item: Submission | Claim }) {
  const members = useMembers();
  const reviewer = members.data?.find((m) => m.user_id === item.reviewed_by)?.display_name;
  const approved = item.status === 'approved';
  const by = [reviewer ? `by ${reviewer}` : null, item.reviewed_at ? lowerDay(when(item.reviewed_at)) : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <View className="gap-1 rounded-2xl bg-white px-3.5 py-3">
      <Text weight="extrabold" className={approved ? 'text-[17px] text-teal-dark' : 'text-[17px] text-warn'}>
        {approved ? 'Approved' : 'Denied'}
        {by ? (
          <Text weight="semibold" className="text-sm text-muted">
            {' '}
            {by}
          </Text>
        ) : null}
      </Text>
      {item.review_note ? <Text className="leading-6 text-ink-2">“{item.review_note}”</Text> : null}
    </View>
  );
}

function Done({ decision, text }: { decision: Decision; text: string }) {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/parent'));
  return (
    <Screen
      tone="parent"
      scroll={false}
      className="flex-1 items-center justify-center gap-3.5 px-8"
      footer={<Button label="Back to the review list" onPress={back} />}>
      <View className="h-24 w-24 items-center justify-center rounded-full bg-teal-light">
        <Check size={52} color={colors.teal.DEFAULT} strokeWidth={2.4} />
      </View>
      <Text weight="extrabold" accessibilityRole="header" className="text-2xl">
        {decision === 'approve' ? 'Approved' : 'Denied'}
      </Text>
      <Text className="text-center leading-6 text-ink-2">{text}</Text>
    </Screen>
  );
}

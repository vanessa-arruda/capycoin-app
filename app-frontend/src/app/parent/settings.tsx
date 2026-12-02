import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { ChevronRight, Mail, Plus } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';

import { api, call, type Schemas } from '@/api/client';
import { Avatar } from '@/components/ui/avatar';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import {
  type Invitation,
  type Kid,
  type Member,
  parentKeys,
  useInvitations,
  useKids,
  useMembers,
} from '@/features/parent/queries';
import { cn } from '@/lib/cn';
import { day, plural } from '@/lib/format';
import { householdsKey, meKey, useSession, useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

const DAY = 24 * 60 * 60 * 1000;

export default function Settings() {
  const { household } = useSignedIn();
  return (
    <Screen
      tone="parent"
      className="gap-4 pt-3"
      header={
        <BackHeader
          title="Settings"
          fallback="/parent"
          right={household.is_admin ? <Tag text="You are the admin" /> : null}
        />
      }>
      <AccountSection />
      <HouseholdSection />
      <ParentsSection />
      <KidsSection />
      <NotificationsSection />
      {household.is_admin ? <DeleteHouseholdSection /> : null}
      <DeleteAccountSection />
      <Text className="px-2 text-center text-[13px] leading-5 text-muted">
        Every parent can edit the household and see the lists. Inviting or removing parents,
        editing kid accounts and deleting the household are for the admin.
      </Text>
    </Screen>
  );
}

function Section({
  title,
  right,
  danger,
  children,
}: {
  title: string;
  right?: ReactNode;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <View
      className={cn(
        'gap-3.5 rounded-[20px] bg-white p-5',
        danger ? 'border-[1.5px] border-danger-border' : 'border border-line',
      )}>
      <View className="flex-row flex-wrap items-center gap-2.5">
        <Text
          weight="extrabold"
          accessibilityRole="header"
          className={cn('flex-1 text-lg', danger && 'text-danger')}>
          {title}
        </Text>
        {right}
      </View>
      {children}
    </View>
  );
}

function Tag({ text }: { text: string }) {
  return (
    <View className="rounded-lg bg-info-light px-2 py-0.5">
      <Text weight="extrabold" className="text-xs text-info">
        {text}
      </Text>
    </View>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <Text className="text-[13px] leading-5 text-muted">{children}</Text>;
}

/** A small outlined button for actions inside a list row. */
function RowButton({
  label,
  onPress,
  danger,
  loading,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ busy: !!loading, disabled: !!loading }}
      disabled={loading}
      onPress={onPress}
      className="h-11 items-center justify-center rounded-[11px] border-[1.5px] border-border bg-white px-3.5 active:opacity-70">
      <Text weight="extrabold" className={cn('text-sm', danger ? 'text-danger' : 'text-ink')}>
        {loading ? 'Wait…' : label}
      </Text>
    </Pressable>
  );
}

function DangerButton({
  label,
  onPress,
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      className={cn(
        'h-12 items-center justify-center rounded-xl px-[18px] active:opacity-80',
        off ? 'bg-danger-light' : 'bg-danger',
      )}>
      <Text weight="extrabold" className={cn('text-[15px]', off ? 'text-danger-dark' : 'text-white')}>
        {loading ? 'Deleting…' : label}
      </Text>
    </Pressable>
  );
}

function Saved({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <Text weight="bold" accessibilityLiveRegion="polite" className="text-sm text-teal-dark">
      Saved
    </Text>
  );
}

function AccountSection() {
  const { user } = useSignedIn();
  const { signOut } = useSession();
  const queryClient = useQueryClient();
  const [name, setName] = useState(user.display_name);
  const dirty = name.trim() !== user.display_name;

  const save = useMutation({
    mutationFn: () => call(api.PATCH('/me', { body: { display_name: name.trim() } })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: meKey, exact: true });
    },
  });

  return (
    <Section title="Your account">
      <TextField label="Your name" value={name} onChangeText={setName} maxLength={100} />
      {user.email ? (
        <Text className="text-sm text-muted">
          Your email is{' '}
          <Text weight="extrabold" className="text-sm text-ink">
            {user.email}
          </Text>
        </Text>
      ) : null}
      {save.error ? <Notice text={save.error.message} /> : null}
      <View className="flex-row flex-wrap items-center gap-3">
        <Button
          label="Save"
          size="md"
          disabled={!dirty || !name.trim()}
          loading={save.isPending}
          onPress={() => save.mutate()}
        />
        <Saved show={save.isSuccess && !dirty} />
        <View className="flex-1" />
        <Button label="Log out" variant="secondary" size="md" onPress={() => void signOut()} />
      </View>
    </Section>
  );
}

function HouseholdSection() {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(household.name);
  const [timezone, setTimezone] = useState(household.timezone);
  const dirty = name.trim() !== household.name || timezone.trim() !== household.timezone;

  const save = useMutation({
    mutationFn: () =>
      call(
        api.PATCH('/households/{household_id}', {
          params: { path: { household_id: household.id } },
          body: { name: name.trim(), timezone: timezone.trim() },
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: householdsKey });
    },
  });

  return (
    <Section title="Household">
      <View className="gap-3.5 md:flex-row">
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          maxLength={100}
          autoCapitalize="words"
          className="md:flex-1"
        />
        <TextField
          label="Time zone"
          value={timezone}
          onChangeText={setTimezone}
          placeholder="Europe/Stockholm"
          autoCapitalize="none"
          autoCorrect={false}
          className="md:flex-1"
        />
      </View>
      <Hint>Task days and deadlines follow this time zone. Any parent can change these.</Hint>
      {save.error ? <Notice text={save.error.message} /> : null}
      <View className="flex-row items-center gap-3">
        <Button
          label="Save"
          size="md"
          disabled={!dirty || !name.trim() || !timezone.trim()}
          loading={save.isPending}
          onPress={() => save.mutate()}
        />
        <Saved show={save.isSuccess && !dirty} />
      </View>
    </Section>
  );
}

function joined(iso: string): string {
  const label = day(iso);
  return label === 'Today' || label === 'Yesterday' ? label.toLowerCase() : label;
}

function ParentsSection() {
  const { household } = useSignedIn();
  const members = useMembers();
  const parents = members.data?.filter((m) => m.role === 'parent') ?? [];

  return (
    <Section title="Parents">
      {members.isPending ? (
        <Loading className="p-4" />
      ) : members.error ? (
        <ErrorState message={members.error.message} onRetry={() => void members.refetch()} />
      ) : (
        <View>
          {parents.map((member, i) => (
            <ParentRow key={member.user_id} member={member} last={i === parents.length - 1} />
          ))}
        </View>
      )}
      {household.is_admin ? <Invitations /> : null}
    </Section>
  );
}

function ParentRow({ member, last }: { member: Member; last: boolean }) {
  const { user, household } = useSignedIn();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const me = member.user_id === user.id;
  const canRemove = household.is_admin && !me && !member.is_admin;

  const remove = useMutation({
    mutationFn: () =>
      call(
        api.DELETE('/households/{household_id}/members/{user_id}', {
          params: {
            path: { household_id: household.id, user_id: member.user_id },
          },
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: parentKeys.members(household.id),
      });
    },
  });

  return (
    <View className={cn('gap-2.5 py-2.5', !last && 'border-b border-divider')}>
      <View className="flex-row items-center gap-3">
        <Avatar id={member.user_id} name={member.display_name} />
        <View className="flex-1">
          <View className="flex-row flex-wrap items-center gap-1.5">
            <Text weight="extrabold" className="text-[15px]">
              {member.display_name}
            </Text>
            {member.is_admin ? <Tag text="Admin" /> : null}
          </View>
          <Text className="text-[13px] text-muted">
            {[member.email, me ? 'you' : `joined ${joined(member.joined_at)}`]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        {canRemove && !confirming ? (
          <RowButton
            label="Remove"
            accessibilityLabel={`Remove ${member.display_name}`}
            danger
            onPress={() => setConfirming(true)}
          />
        ) : null}
      </View>
      {confirming ? (
        <View className="gap-2.5 rounded-xl bg-parent-soft p-3">
          <Text className="text-sm leading-5 text-ink-2">
            Remove {member.display_name} from {household.name}? They lose access to the kids, tasks
            and prizes here. Their account stays.
          </Text>
          {remove.error ? <Notice text={remove.error.message} /> : null}
          <View className="flex-row flex-wrap gap-2">
            <RowButton label="Keep" onPress={() => setConfirming(false)} />
            <RowButton
              label={`Remove ${member.display_name}`}
              danger
              loading={remove.isPending}
              onPress={() => remove.mutate()}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Invitations() {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const invitations = useInvitations(true);
  const [email, setEmail] = useState('');

  const invite = useMutation({
    mutationFn: () =>
      call(
        api.POST('/households/{household_id}/invitations', {
          params: { path: { household_id: household.id } },
          body: { email: email.trim() },
        }),
      ),
    onSuccess: async () => {
      setEmail('');
      await queryClient.invalidateQueries({
        queryKey: parentKeys.invitations(household.id),
      });
    },
  });

  return (
    <View className="gap-2 pt-1">
      <View className="gap-2 md:flex-row md:items-end">
        <TextField
          label="Invite a parent"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            invite.reset();
          }}
          placeholder="their email"
          inputMode="email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          className="md:flex-1"
        />
        <Button
          label="Send invite"
          size="md"
          disabled={!email.includes('@')}
          loading={invite.isPending}
          onPress={() => invite.mutate()}
          className="md:h-[52px]"
        />
      </View>
      {invite.error ? <Notice text={invite.error.message} /> : null}
      {invite.isSuccess ? (
        <Text weight="bold" accessibilityLiveRegion="polite" className="text-sm text-teal-dark">
          Invite sent. The link works for 7 days.
        </Text>
      ) : null}
      {invitations.error ? <Notice text={invitations.error.message} /> : null}
      {invitations.data?.map((invitation) => (
        <InvitationRow key={invitation.id} invitation={invitation} />
      ))}
    </View>
  );
}

function expiresIn(iso: string): string {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / DAY);
  return days <= 1 ? 'link expires within a day' : `link expires in ${plural(days, 'day')}`;
}

function InvitationRow({ invitation }: { invitation: Invitation }) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const revoke = useMutation({
    mutationFn: () =>
      call(
        api.DELETE('/households/{household_id}/invitations/{invitation_id}', {
          params: {
            path: { household_id: household.id, invitation_id: invitation.id },
          },
        }),
      ),
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: parentKeys.invitations(household.id),
      });
    },
  });

  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2.5 rounded-xl bg-parent-soft py-1 pl-3 pr-1">
        <Mail size={18} color={colors.muted} strokeWidth={2} />
        <Text className="flex-1 text-sm">
          <Text weight="extrabold" className="text-sm">
            {invitation.email}
          </Text>
          <Text className="text-sm text-muted"> · {expiresIn(invitation.expires_at)}</Text>
        </Text>
        <Button
          label="Revoke"
          variant="ghost"
          size="md"
          accessibilityLabel={`Revoke the invite to ${invitation.email}`}
          loading={revoke.isPending}
          onPress={() => revoke.mutate()}
          className="px-3"
        />
      </View>
      {revoke.error ? <Notice text={revoke.error.message} /> : null}
    </View>
  );
}

function KidsSection() {
  const { household } = useSignedIn();
  const kids = useKids();
  const add = household.is_admin ? (
    <Link href="/parent/kids/new" asChild>
      <Pressable
        accessibilityRole="link"
        className="h-11 flex-row items-center gap-1.5 rounded-xl border-[1.5px] border-teal bg-white px-4 active:opacity-70">
        <Plus size={16} color={colors.teal.DEFAULT} strokeWidth={2.6} />
        <Text weight="extrabold" className="text-[15px] text-teal">
          Add a kid
        </Text>
      </Pressable>
    </Link>
  ) : null;

  return (
    <Section title="Kid accounts" right={add}>
      {kids.isPending ? (
        <Loading className="p-4" />
      ) : kids.error ? (
        <ErrorState message={kids.error.message} onRetry={() => void kids.refetch()} />
      ) : kids.data.length === 0 ? (
        <Hint>No kids yet.</Hint>
      ) : (
        <View>
          {kids.data.map((kid, i) => (
            <KidRow key={kid.id} kid={kid} last={i === kids.data.length - 1} />
          ))}
        </View>
      )}
      <Hint>
        A kid needs a username and password, or an email. Adding an email sends a code to it first,
        so only an address you can read gets saved.
      </Hint>
    </Section>
  );
}

function LoginMethod({ kid }: { kid: Kid }) {
  const strong = (text: string) => (
    <Text weight="extrabold" className="text-[13px] text-ink">
      {text}
    </Text>
  );
  if (!kid.username && !kid.email) return <>Cannot log in yet</>;
  return (
    <>
      Logs in with{' '}
      {kid.username ? (
        <>
          username {strong(kid.username)} and a password
          {kid.email ? ', or ' : ''}
        </>
      ) : null}
      {kid.email ? <>a code sent to {strong(kid.email)}</> : null}
    </>
  );
}

function KidRow({ kid, last }: { kid: Kid; last: boolean }) {
  const { household } = useSignedIn();
  const body = (
    <>
      <Avatar id={kid.id} name={kid.display_name} />
      <View className="flex-1">
        <Text weight="extrabold" className="text-[15px]">
          {kid.display_name}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted">
          <LoginMethod kid={kid} />
        </Text>
      </View>
    </>
  );
  const row = cn('flex-row items-center gap-3 py-2.5', !last && 'border-b border-divider');

  if (!household.is_admin) {
    return (
      <Link href={{ pathname: '/parent/kids/[kidId]', params: { kidId: kid.id } }} asChild>
        <Pressable accessibilityRole="link" className={cn(row, 'min-h-11 active:opacity-70')}>
          {body}
          <ChevronRight size={20} color={colors.muted} strokeWidth={2.2} />
        </Pressable>
      </Link>
    );
  }
  return (
    <View className={row}>
      {body}
      <Link
        href={{
          pathname: '/parent/kids/[kidId]/settings',
          params: { kidId: kid.id },
        }}
        asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Edit ${kid.display_name}`}
          className="h-11 items-center justify-center rounded-[11px] border-[1.5px] border-border bg-white px-3.5 active:opacity-70">
          <Text weight="extrabold" className="text-sm">
            Edit
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}

type Preference = Schemas['Preference'];

const prefsKey = ['me', 'notification-preferences'] as const;

const PARENT_TYPES: { type: Preference['type']; label: string }[] = [
  { type: 'task_submitted', label: 'A kid finishes a task' },
  { type: 'prize_claimed', label: 'A kid asks for a prize' },
];

const CHANNELS: { channel: Preference['channel']; label: string }[] = [
  { channel: 'in_app', label: 'In the app' },
  { channel: 'email', label: 'Email' },
];

function NotificationsSection() {
  const queryClient = useQueryClient();
  const prefs = useQuery({
    queryKey: prefsKey,
    queryFn: () => call(api.GET('/me/notification-preferences')),
  });

  const save = useMutation({
    mutationFn: (preferences: Preference[]) =>
      call(api.PUT('/me/notification-preferences', { body: { preferences } })),
    onMutate: async (preferences) => {
      await queryClient.cancelQueries({ queryKey: prefsKey });
      queryClient.setQueryData(prefsKey, preferences);
    },
    onSuccess: (saved) => queryClient.setQueryData(prefsKey, saved),
    onError: () => void queryClient.invalidateQueries({ queryKey: prefsKey }),
  });

  const toggle = (type: Preference['type'], channel: Preference['channel'], enabled: boolean) => {
    const current = queryClient.getQueryData<Preference[]>(prefsKey) ?? [];
    save.mutate(
      current.map((p) => (p.type === type && p.channel === channel ? { ...p, enabled } : p)),
    );
  };

  const enabled = (type: Preference['type'], channel: Preference['channel']) =>
    prefs.data?.find((p) => p.type === type && p.channel === channel)?.enabled ?? false;

  return (
    <Section title="Notifications">
      {prefs.isPending ? (
        <Loading className="p-4" />
      ) : prefs.error ? (
        <ErrorState message={prefs.error.message} onRetry={() => void prefs.refetch()} />
      ) : (
        <View>
          <View className="flex-row items-center gap-2 pb-1">
            <View className="flex-1" />
            {CHANNELS.map((c) => (
              <Text
                key={c.channel}
                weight="bold"
                className="w-[72px] text-center text-xs text-muted">
                {c.label}
              </Text>
            ))}
          </View>
          {PARENT_TYPES.filter((t) => prefs.data.some((p) => p.type === t.type)).map(
            (t, i, all) => (
              <View
                key={t.type}
                className={cn(
                  'flex-row items-center gap-2 py-2.5',
                  i < all.length - 1 && 'border-b border-divider',
                )}>
                <Text weight="bold" className="flex-1 text-[15px]">
                  {t.label}
                </Text>
                {CHANNELS.map((c) => (
                  <View key={c.channel} className="w-[72px] items-center">
                    <Switch
                      accessibilityLabel={`${t.label}: ${c.label}`}
                      value={enabled(t.type, c.channel)}
                      onValueChange={(value) => toggle(t.type, c.channel, value)}
                      trackColor={{
                        false: colors.border,
                        true: colors.teal.DEFAULT,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                ))}
              </View>
            ),
          )}
        </View>
      )}
      {save.error ? <Notice text={save.error.message} /> : null}
      <Hint>Notification emails are not sent yet. Your choice is kept for when they are.</Hint>
    </Section>
  );
}

function DeleteHouseholdSection() {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState('');

  const remove = useMutation({
    mutationFn: () =>
      call(
        api.DELETE('/households/{household_id}', {
          params: { path: { household_id: household.id } },
          body: { confirm_name: typed },
        }),
      ),
    onSuccess: async () => {
      router.replace('/');
      await queryClient.invalidateQueries({ queryKey: householdsKey });
    },
  });

  return (
    <Section title="Delete household" danger>
      <Text className="text-sm leading-[21px] text-ink-2">
        Deletes every task, prize, coin and kid account in {household.name}. This cannot be undone.
        Type the household name to confirm.
      </Text>
      <View className="gap-2 md:flex-row md:items-end">
        <TextField
          label="Household name"
          value={typed}
          onChangeText={setTyped}
          placeholder={household.name}
          autoCapitalize="none"
          autoCorrect={false}
          className="md:flex-1"
        />
        <DangerButton
          label="Delete for good"
          disabled={typed !== household.name}
          loading={remove.isPending}
          onPress={() => remove.mutate()}
        />
      </View>
      {remove.error ? <Notice text={remove.error.message} /> : null}
    </Section>
  );
}

function DeleteAccountSection() {
  const { household } = useSignedIn();
  const { forget } = useSession();
  const members = useMembers();
  const [step, setStep] = useState<'start' | 'confirm'>('start');
  const [typed, setTyped] = useState('');
  const needsName = household.is_admin && members.data?.length === 1;

  const remove = useMutation({
    mutationFn: () =>
      call(api.DELETE('/me', needsName ? { body: { confirm_household_names: [typed] } } : {})),
    onSuccess: () => forget(),
  });

  return (
    <Section title="Delete your account" danger>
      <Text className="text-sm leading-[21px] text-ink-2">
        Deletes your login, your notifications and your settings. Tasks, prizes and reviews you made
        stay in the household.
      </Text>
      <Text className="text-sm leading-[21px] text-ink-2">
        If you are the admin of a household that has other parents or kids, remove them or delete
        the household first. A household where you are the only member is deleted with your account.
      </Text>
      {step === 'start' ? (
        <View className="self-start">
          <RowButton label="Delete my account" danger onPress={() => setStep('confirm')} />
        </View>
      ) : (
        <View className="gap-2.5">
          {needsName ? (
            <TextField
              label={`Type ${household.name} to delete it with your account`}
              value={typed}
              onChangeText={setTyped}
              placeholder={household.name}
              autoCapitalize="none"
              autoCorrect={false}
            />
          ) : (
            <Text weight="bold" className="text-sm">
              Are you sure? This cannot be undone.
            </Text>
          )}
          {remove.error ? <Notice text={remove.error.message} /> : null}
          <View className="flex-row flex-wrap gap-2">
            <Button
              label="Cancel"
              variant="secondary"
              size="md"
              onPress={() => {
                setStep('start');
                setTyped('');
                remove.reset();
              }}
            />
            <DangerButton
              label="Delete for good"
              disabled={needsName && typed !== household.name}
              loading={remove.isPending}
              onPress={() => remove.mutate()}
            />
          </View>
        </View>
      )}
    </Section>
  );
}

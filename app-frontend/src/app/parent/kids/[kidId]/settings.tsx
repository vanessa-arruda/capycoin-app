import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Info } from 'lucide-react-native';
import { Fragment, type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { api, call, type Schemas } from '@/api/client';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import {
  EmailCodeFields,
  normalizeUsername,
  useEmailCode,
  usernameError,
  usernameHint,
  usernameValid,
} from '@/features/parent/kid-login';
import { type Kid, parentKeys, useKid } from '@/features/parent/queries';
import { cn } from '@/lib/cn';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

type Edit = 'name' | 'username' | 'password' | 'email' | 'remove';

export default function KidSettings() {
  const { kidId } = useLocalSearchParams<{ kidId: string }>();
  const { household } = useSignedIn();
  const kid = useKid(kidId);
  const [edit, setEdit] = useState<Edit | null>(null);
  const fallback = { pathname: '/parent/kids/[kidId]', params: { kidId } } as const;

  if (kid.isPending || kid.error) {
    return (
      <Screen tone="parent" header={<BackHeader title="Settings" fallback={fallback} />}>
        {kid.error ? <ErrorState message={kid.error.message} onRetry={() => void kid.refetch()} /> : <Loading />}
      </Screen>
    );
  }

  const k = kid.data;
  const admin = household.is_admin;
  const open = (to: Edit) => (admin ? () => setEdit(to) : undefined);
  const close = () => setEdit(null);
  const missing = admin ? 'Add' : 'Not set up';

  return (
    <Screen
      tone="parent"
      header={<BackHeader title={`${k.display_name}'s settings`} fallback={fallback} />}
      className="gap-5"
      refreshing={kid.isRefetching}
      onRefresh={() => void kid.refetch()}>
      {admin ? null : (
        <View className="flex-row items-start gap-2 rounded-[14px] bg-info-light px-3 py-2.5">
          <Info size={18} color={colors.info.DEFAULT} strokeWidth={2.2} />
          <Text weight="bold" className="flex-1 text-sm leading-5 text-info">
            Only the household admin can change these.
          </Text>
        </View>
      )}

      <Group title="Profile" note={`${k.display_name} and the parents see this name.`}>
        <Row label="Name" value={k.display_name} strong onPress={open('name')} />
      </Group>

      <Group
        title={`How ${k.display_name} logs in`}
        note={`${k.display_name} needs at least one of these. With both, either works on the sign-in screen.`}>
        <Row label="Username" value={k.username ?? missing} strong={!!k.username} onPress={open('username')} />
        {k.username ? (
          <Row label="Password" value={admin ? 'Change' : 'Set'} action={admin} onPress={open('password')} />
        ) : null}
        <Row
          label="Code by email"
          value={k.email ?? missing}
          strong={!!k.email}
          action={admin && !k.email}
          onPress={open('email')}
        />
      </Group>

      {admin ? (
        <View className="gap-2.5 rounded-[18px] border-[1.5px] border-danger-border bg-white p-4">
          <Text weight="extrabold" accessibilityRole="header" className="text-[17px] text-danger">
            Remove {k.display_name}
          </Text>
          <Text className="text-sm leading-5 text-ink-2">
            Deletes {k.display_name}'s account with their coins, tasks and history. This cannot be undone.
          </Text>
          <Button label={`Remove ${k.display_name}`} variant="destructive" size="md" onPress={() => setEdit('remove')} />
        </View>
      ) : null}

      {edit === 'name' ? <NameSheet kid={k} onClose={close} /> : null}
      {edit === 'username' ? <UsernameSheet kid={k} onClose={close} /> : null}
      {edit === 'password' ? <PasswordSheet kid={k} onClose={close} /> : null}
      {edit === 'email' ? <EmailSheet kid={k} onClose={close} /> : null}
      {edit === 'remove' ? <RemoveSheet kid={k} onClose={close} /> : null}
    </Screen>
  );
}

function Group({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const rows = Array.isArray(children) ? children.filter(Boolean) : [children];
  return (
    <View className="gap-2">
      <Text weight="extrabold" accessibilityRole="header" className="mx-1 text-[13px] uppercase tracking-wide text-muted">
        {title}
      </Text>
      <View className="overflow-hidden rounded-[18px] bg-white">
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 ? <View className="h-px bg-divider" /> : null}
            {row}
          </Fragment>
        ))}
      </View>
      <Text className="mx-1 text-[13px] leading-[18px] text-muted">{note}</Text>
    </View>
  );
}

type RowProps = { label: string; value: string; strong?: boolean; action?: boolean; onPress?: () => void };

/** A setting and its value; a button that opens its sheet when the parent can change it. */
function Row({ label, value, strong = false, action = false, onPress }: RowProps) {
  const body = (
    <>
      <Text weight="extrabold" className="flex-1">
        {label}
      </Text>
      <Text
        weight="bold"
        numberOfLines={1}
        className={cn('shrink text-[15px]', action ? 'text-teal' : strong ? 'text-ink' : 'text-muted')}>
        {value}
      </Text>
    </>
  );
  if (!onPress) {
    return <View className="min-h-14 flex-row items-center gap-3 px-3.5 py-2.5">{body}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      className="min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:bg-parent-soft">
      {body}
      <ChevronRight size={18} color={colors.chevron} strokeWidth={2.2} />
    </Pressable>
  );
}

function useKidUpdate(kid: Kid, onDone: () => void) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas['KidUpdate']) =>
      call(
        api.PATCH('/households/{household_id}/kids/{kid_id}', {
          params: { path: { household_id: household.id, kid_id: kid.id } },
          body,
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: parentKeys.all(household.id) });
      onDone();
    },
  });
}

type SheetProps = { kid: Kid; onClose: () => void };

function Actions({
  label,
  disabled,
  loading,
  danger = false,
  onSave,
  onClose,
}: {
  label: string;
  disabled: boolean;
  loading: boolean;
  danger?: boolean;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <View className="flex-row gap-2.5">
      <Button label="Cancel" variant="secondary" className="h-[52px] flex-1 rounded-[14px]" onPress={onClose} />
      <Button
        label={label}
        className={cn('h-[52px] flex-[2] rounded-[14px]', danger && 'border-danger bg-danger')}
        disabled={disabled}
        loading={loading}
        onPress={onSave}
      />
    </View>
  );
}

function NameSheet({ kid, onClose }: SheetProps) {
  const [name, setName] = useState(kid.display_name);
  const save = useKidUpdate(kid, onClose);
  const trimmed = name.trim();
  return (
    <Sheet visible title="Change name" onClose={onClose}>
      <TextField label="Name" value={name} onChangeText={setName} maxLength={100} autoFocus />
      {save.error ? <Notice text={save.error.message} /> : null}
      <Actions
        label="Save"
        disabled={!trimmed || trimmed === kid.display_name}
        loading={save.isPending}
        onSave={() => save.mutate({ display_name: trimmed })}
        onClose={onClose}
      />
    </Sheet>
  );
}

function UsernameSheet({ kid, onClose }: SheetProps) {
  const [username, setUsername] = useState(kid.username ?? '');
  const [password, setPassword] = useState('');
  const save = useKidUpdate(kid, onClose);
  const user = normalizeUsername(username);
  const adding = !kid.username;
  const valid = usernameValid(user) && (!adding || password.length >= 8);
  const changed = user !== (kid.username ?? '');

  return (
    <Sheet visible title={adding ? 'Add a username' : 'Change username'} onClose={onClose}>
      <TextField
        label="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        maxLength={50}
        autoFocus
        error={usernameError(user)}
        hint={usernameHint}
      />
      {adding ? (
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          maxLength={128}
          hint={`At least 8 characters. ${kid.display_name} types it with the username.`}
        />
      ) : null}
      {save.error ? <Notice text={save.error.message} /> : null}
      <Actions
        label="Save"
        disabled={!changed || !valid}
        loading={save.isPending}
        onSave={() => save.mutate(adding ? { username: user, password } : { username: user })}
        onClose={onClose}
      />
      {kid.username && kid.email ? (
        <TurnOff
          text={`${kid.display_name} can still log in with a code sent to ${kid.email}.`}
          label="Turn off username login"
          loading={save.isPending}
          onPress={() => save.mutate({ username: null })}
        />
      ) : null}
    </Sheet>
  );
}

function PasswordSheet({ kid, onClose }: SheetProps) {
  const [password, setPassword] = useState('');
  const save = useKidUpdate(kid, onClose);
  return (
    <Sheet visible title={`New password for ${kid.display_name}`} onClose={onClose}>
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        maxLength={128}
        autoFocus
        hint={`At least 8 characters. ${kid.display_name} is logged out on every device and uses the new one next time.`}
      />
      {save.error ? <Notice text={save.error.message} /> : null}
      <Actions
        label="Set password"
        disabled={password.length < 8}
        loading={save.isPending}
        onSave={() => save.mutate({ password })}
        onClose={onClose}
      />
    </Sheet>
  );
}

function EmailSheet({ kid, onClose }: SheetProps) {
  const email = useEmailCode(kid.email ?? '');
  const save = useKidUpdate(kid, onClose);
  const changed = email.address !== (kid.email ?? '');

  return (
    <Sheet visible title={kid.email ? 'Change email' : 'Add an email'} onClose={onClose}>
      {kid.email ? null : (
        <Text className="text-[15px] leading-[22px] text-ink-2">
          {kid.display_name} can then log in with a code sent to this email, with no password to remember.
        </Text>
      )}
      <EmailCodeFields state={email} needsCode={changed && !!email.address} />
      {save.error ? <Notice text={save.error.message} /> : null}
      <Actions
        label={kid.email ? 'Save' : 'Add email'}
        disabled={!changed || !email.ready}
        loading={save.isPending}
        onSave={() => save.mutate({ email: email.address, code: email.code })}
        onClose={onClose}
      />
      {kid.email && kid.username ? (
        <TurnOff
          text={`${kid.display_name} can still log in with the username ${kid.username}.`}
          label="Turn off email login"
          loading={save.isPending}
          onPress={() => save.mutate({ email: null })}
        />
      ) : null}
    </Sheet>
  );
}

/** Removes one way to log in, shown only while the kid has the other. */
function TurnOff({ text, label, loading, onPress }: { text: string; label: string; loading: boolean; onPress: () => void }) {
  return (
    <View className="gap-1.5 border-t border-divider pt-3">
      <Text className="text-sm text-muted">{text}</Text>
      <Button label={label} variant="ghost" size="md" className="self-start px-0" disabled={loading} onPress={onPress} />
    </View>
  );
}

function RemoveSheet({ kid, onClose }: SheetProps) {
  const { household } = useSignedIn();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () =>
      call(
        api.DELETE('/households/{household_id}/kids/{kid_id}', {
          params: { path: { household_id: household.id, kid_id: kid.id } },
        }),
      ),
    onSuccess: async () => {
      router.dismissTo('/parent/kids');
      // The kid is gone, so their own queries would only get 404.
      queryClient.removeQueries({ queryKey: parentKeys.kid(household.id, kid.id) });
      await queryClient.invalidateQueries({
        queryKey: parentKeys.all(household.id),
        predicate: (query) => query.queryKey[3] !== kid.id,
      });
    },
  });

  return (
    <Sheet visible title={`Remove ${kid.display_name} for good?`} onClose={onClose}>
      <Text className="text-[15px] leading-[22px] text-ink-2">
        {kid.display_name}'s account, coins, tasks and history are deleted for good. {kid.display_name} can't log in
        again.
      </Text>
      {remove.error ? <Notice text={remove.error.message} /> : null}
      <Actions
        label="Remove for good"
        danger
        disabled={false}
        loading={remove.isPending}
        onSave={() => remove.mutate()}
        onClose={onClose}
      />
    </Sheet>
  );
}

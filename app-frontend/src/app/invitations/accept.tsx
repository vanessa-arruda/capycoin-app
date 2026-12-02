import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Check, House } from 'lucide-react-native';
import { View } from 'react-native';

import { api, ApiError, call } from '@/api/client';
import { BrandRow } from '@/components/brand';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { EmailCodeLogin } from '@/features/auth/email-code-login';
import { useInvitationToken } from '@/features/invitations/invitation-token';
import { householdsKey, useSession } from '@/session/session';
import { colors } from '@/theme/colors';

/** Opened from the link in an invitation email. */
export default function AcceptInvitation() {
  const token = useInvitationToken();
  const { session, signOut } = useSession();
  const queryClient = useQueryClient();

  const join = useMutation({
    mutationFn: () => call(api.POST('/invitations/accept', { body: { token: token ?? '' } })),
  });
  const status = join.error instanceof ApiError ? join.error.status : null;

  const goHome = async () => {
    await queryClient.invalidateQueries({ queryKey: householdsKey });
    router.replace('/');
  };

  let content;
  if (!token || status === 404) {
    content = <NoLongerWorks />;
  } else if (join.data || status === 409) {
    content = (
      <Card className="gap-3.5 rounded-3xl px-5 py-6">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-teal">
          <Check size={30} color="#FFFFFF" strokeWidth={2.8} />
        </View>
        <Text weight="extrabold" accessibilityRole="header" className="text-[26px] leading-8">
          {join.data ? `You joined ${join.data.name}` : 'You are already in this household'}
        </Text>
        <Text className="leading-6 text-ink-2">
          The kids' tasks and prize requests show up in your review list.
        </Text>
        <Button label={join.data ? `Go to ${join.data.name}` : 'Go to the app'} onPress={goHome} />
      </Card>
    );
  } else if (session.status === 'loading') {
    content = <Loading />;
  } else if (session.status !== 'signed-in') {
    content = (
      <>
        <Invited />
        <EmailCodeLogin
          emailHint="Use the address the invitation was sent to. New to Capycoin? We make your account with it, named after the start of your email. You can change the name later in your settings."
          submitLabel="Log in and join"
          onSignedIn={() => join.mutate()}
        />
        {join.error ? <Notice text={join.error.message} /> : null}
      </>
    );
  } else if (status === 403 || session.user.role === 'kid') {
    content = (
      <>
        <Invited />
        <Notice
          text={
            session.user.role === 'kid'
              ? 'Invitations are for parents. Log out, then log in with the invited email.'
              : `This invitation was sent to another email. You are logged in as ${session.user.email ?? session.user.display_name}.`
          }
        />
        <Button label="Log out and use the invited email" onPress={() => void signOut()} />
      </>
    );
  } else {
    content = (
      <>
        <Invited />
        <View className="flex-row items-center gap-3 rounded-[18px] bg-white px-3.5 py-3">
          <Avatar id={session.user.id} name={session.user.display_name} />
          <View className="flex-1">
            <Text weight="bold" className="text-[13px] text-muted">
              Logged in as
            </Text>
            <Text weight="extrabold">{session.user.email ?? session.user.display_name}</Text>
          </View>
        </View>
        {join.error ? <Notice text={join.error.message} /> : null}
        <Button label="Join the household" loading={join.isPending} onPress={() => join.mutate()} />
        <Button label="Not you? Log out" variant="ghost" size="md" onPress={() => void signOut()} />
      </>
    );
  }

  return (
    <Screen className="gap-5 px-6 pt-10">
      <BrandRow />
      {content}
    </Screen>
  );
}

function Invited() {
  return (
    <Card className="gap-3.5 rounded-3xl px-5 py-5">
      <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-teal-light">
        <House size={26} color={colors.teal.dark} strokeWidth={2} />
      </View>
      <Text weight="extrabold" accessibilityRole="header" className="text-[26px] leading-8">
        You're invited to a household
      </Text>
      <Text className="leading-6 text-ink-2">
        As a parent there, you can add tasks and prizes, check the kids' tasks and say yes or no to
        their prize requests.
      </Text>
    </Card>
  );
}

function NoLongerWorks() {
  return (
    <Card className="gap-3 rounded-3xl px-5 py-5">
      <Text weight="extrabold" accessibilityRole="header" className="text-2xl leading-8">
        This invitation no longer works
      </Text>
      <Text className="leading-6 text-ink-2">
        It expired, was cancelled or was already used. Ask the household's admin to send you a new
        one. Invitations work for 7 days.
      </Text>
      <Button label="Go to log in" variant="secondary" onPress={() => router.replace('/')} />
    </Card>
  );
}

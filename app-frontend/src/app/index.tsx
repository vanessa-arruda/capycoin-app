import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { ErrorState, Loading } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useSession } from '@/session/session';

/** Sends each user to the right part of the app. */
export default function Index() {
  const { session, signOut } = useSession();

  if (session.status === 'loading') return <Loading />;
  if (session.status === 'signed-out') return <Redirect href="/login" />;
  if (session.status === 'error') {
    return (
      <Screen scroll={false} className="justify-center">
        <ErrorState message={session.message} onRetry={session.retry} />
      </Screen>
    );
  }
  if (session.user.role === 'parent') {
    return <Redirect href={session.household ? '/parent' : '/setup'} />;
  }
  if (session.household) return <Redirect href="/kid" />;

  // A kid account always belongs to a household, unless it was just removed.
  return (
    <Screen scroll={false} className="justify-center">
      <View className="items-center gap-3 rounded-[20px] bg-white px-5 py-7">
        <Text weight="extrabold" className="text-xl">
          You are not in a household
        </Text>
        <Text className="text-center text-muted">Ask a parent to add you again.</Text>
        <Button label="Log out" variant="secondary" size="md" onPress={() => void signOut()} />
      </View>
    </Screen>
  );
}

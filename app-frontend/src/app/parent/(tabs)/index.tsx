import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { useSession } from '@/session/session';

export default function Placeholder() {
  const { signOut } = useSession();
  return (
    <Screen tone="parent" className="pt-7">
      <Text weight="extrabold" accessibilityRole="header" className="text-[28px]">
        To review
      </Text>
      <Button label="Log out" variant="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}

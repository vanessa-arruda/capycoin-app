import { Link } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { useUnreadCount } from '@/features/notifications/queries';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

/** The top of the parent tabs: household name, notifications and settings. */
export function ParentHeader() {
  const { user, household } = useSignedIn();
  const unread = useUnreadCount();
  return (
    <View className="min-h-12 flex-row items-center gap-2">
      <Text weight="extrabold" accessibilityRole="header" numberOfLines={1} className="flex-1 px-1 text-xl">
        {household.name}
      </Text>
      <Link href="/parent/notifications" asChild>
        <IconButton
          label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          icon={<Bell size={21} color={colors.ink.DEFAULT} strokeWidth={2} />}
          badge={unread}
        />
      </Link>
      <Link href="/parent/settings" asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Settings, ${user.display_name}${household.is_admin ? ', admin' : ''}`}>
          <Avatar id={user.id} name={user.display_name} size={44} />
        </Pressable>
      </Link>
    </View>
  );
}

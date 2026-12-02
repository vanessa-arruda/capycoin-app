import { Tabs } from 'expo-router/js-tabs';
import { ClipboardCheck, Gift, Inbox, Users } from 'lucide-react-native';

import { useTabOptions } from '@/components/navigation/tab-options';
import { Sidebar } from '@/features/parent/sidebar';
import { useWide } from '@/lib/use-wide';
import { colors } from '@/theme/colors';

export default function ParentTabs() {
  const options = useTabOptions(colors.line);
  const wide = useWide();
  return (
    <Tabs
      tabBar={wide ? (props) => <Sidebar {...props} /> : undefined}
      screenOptions={{
        ...options,
        tabBarPosition: wide ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: colors.parent.bg },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Review', tabBarIcon: ({ color }) => <Inbox size={24} color={color} strokeWidth={2} /> }}
      />
      <Tabs.Screen
        name="kids"
        options={{ title: 'Kids', tabBarIcon: ({ color }) => <Users size={24} color={color} strokeWidth={2} /> }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color }) => <ClipboardCheck size={24} color={color} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="prizes"
        options={{ title: 'Prizes', tabBarIcon: ({ color }) => <Gift size={24} color={color} strokeWidth={2} /> }}
      />
      {/* In the sidebar on wide screens; phones open it from the review screen. */}
      <Tabs.Screen name="history" options={{ title: 'Coin history', tabBarItemStyle: { display: 'none' } }} />
    </Tabs>
  );
}

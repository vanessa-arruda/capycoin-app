import { Tabs } from 'expo-router/js-tabs';
import { Gift, House, Wallet } from 'lucide-react-native';

import { useTabOptions } from '@/components/navigation/tab-options';
import { colors } from '@/theme/colors';

export default function KidTabs() {
  const options = useTabOptions(colors.kid.nav);
  return (
    <Tabs screenOptions={{ ...options, sceneStyle: { backgroundColor: colors.kid.bg } }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <House size={24} color={color} strokeWidth={2} /> }}
      />
      <Tabs.Screen
        name="store"
        options={{ title: 'Store', tabBarIcon: ({ color }) => <Gift size={24} color={color} strokeWidth={2} /> }}
      />
      <Tabs.Screen
        name="wallet"
        options={{ title: 'Wallet', tabBarIcon: ({ color }) => <Wallet size={24} color={color} strokeWidth={2} /> }}
      />
    </Tabs>
  );
}

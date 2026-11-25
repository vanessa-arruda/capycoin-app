import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/index';
import { Link } from 'expo-router';
import { History, Settings } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandRow } from '@/components/brand';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/cn';
import { useSignedIn } from '@/session/session';
import { colors } from '@/theme/colors';

import { usePendingClaims, usePendingSubmissions } from './queries';

/** The parent tabs as a sidebar, for wide screens. */
export function Sidebar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const { household } = useSignedIn();
  const insets = useSafeAreaInsets();
  const submissions = usePendingSubmissions();
  const claims = usePendingClaims();
  const toReview = (submissions.data?.items.length ?? 0) + (claims.data?.items.length ?? 0);

  return (
    <View
      accessibilityRole="navigation"
      className="w-[232px] gap-[22px] border-r border-line bg-white px-4 py-[22px]"
      style={{ paddingTop: insets.top + 22 }}>
      <View className="px-1.5">
        <BrandRow width={144} />
      </View>
      <View className="h-12 justify-center rounded-[14px] border-[1.5px] border-line bg-parent-soft px-3">
        <Text weight="extrabold" numberOfLines={1} className="text-[15px]">
          {household.name}
        </Text>
      </View>
      <View className="gap-0.5">
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const color = focused ? colors.teal.dark : colors.ink[2];
          const icon =
            route.name === 'history' ? (
              <History size={20} color={color} strokeWidth={2} />
            ) : (
              options.tabBarIcon?.({ focused, color, size: 20 })
            );
          return (
            <Item
              key={route.key}
              label={String(options.title ?? route.name)}
              icon={icon}
              focused={focused}
              count={route.name === 'index' ? toReview : 0}
              onPress={() => navigateToTab(route.key)}
            />
          );
        })}
        <Link href="/parent/settings" asChild>
          <Item label="Settings" icon={<Settings size={20} color={colors.ink[2]} strokeWidth={2} />} focused={false} />
        </Link>
      </View>
    </View>
  );
}

type ItemProps = {
  label: string;
  icon: ReactNode;
  focused: boolean;
  count?: number;
  onPress?: () => void;
};

function Item({ label, icon, focused, count = 0, onPress, ...props }: ItemProps) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      className={cn('h-11 flex-row items-center gap-3 rounded-xl px-3 active:opacity-80', focused && 'bg-teal-soft')}
      {...props}>
      {icon}
      <Text weight={focused ? 'extrabold' : 'bold'} className={cn('flex-1 text-[15px]', focused ? 'text-teal-dark' : 'text-ink-2')}>
        {label}
      </Text>
      {count ? (
        <View className="rounded-full bg-teal px-[7px] py-px">
          <Text weight="extrabold" className="text-xs text-white">
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

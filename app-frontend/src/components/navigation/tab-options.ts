import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';

/** Bottom tab bar look from the design. */
export function useTabOptions(border: string) {
  const insets = useSafeAreaInsets();
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.teal.DEFAULT,
    tabBarInactiveTintColor: colors.muted,
    tabBarLabelStyle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, lineHeight: 16 },
    tabBarItemStyle: { height: 54, gap: 2 },
    tabBarStyle: {
      backgroundColor: '#FFFFFF',
      borderTopColor: border,
      height: 64 + insets.bottom,
      paddingTop: 4,
      paddingBottom: 6 + insets.bottom,
    },
  } as const;
}

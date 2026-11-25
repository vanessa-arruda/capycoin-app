import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';

export default function ParentLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.parent.bg } }} />
  );
}

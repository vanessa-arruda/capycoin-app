import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';

export default function KidLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.kid.bg } }} />;
}

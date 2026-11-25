import '../global.css';

import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from '@/lib/query-client';
import { SessionProvider, useSession } from '@/session/session';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <StatusBar style="dark" />
          <Navigation ready={fontsLoaded || !!fontError} />
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function Navigation({ ready }: { ready: boolean }) {
  const { session } = useSession();
  const loading = !ready || session.status === 'loading';

  useEffect(() => {
    if (!loading) void SplashScreen.hideAsync();
  }, [loading]);

  const signedIn = session.status === 'signed-in' ? session : null;
  const role = signedIn?.user.role;
  const hasHousehold = !!signedIn?.household;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#EEF6F3' } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="invitations/accept" />
      <Stack.Protected guard={session.status === 'signed-out'}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'parent' && !hasHousehold}>
        <Stack.Screen name="setup" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'kid' && hasHousehold}>
        <Stack.Screen name="kid" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'parent' && hasHousehold}>
        <Stack.Screen name="parent" />
      </Stack.Protected>
    </Stack>
  );
}

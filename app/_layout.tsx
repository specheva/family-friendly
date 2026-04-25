import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { RosterProvider } from '@/context/RosterContext';
import { JobsProvider } from '@/context/JobsContext';
import { NeighborsProvider } from '@/context/NeighborsContext';
import { FeedProvider } from '@/context/FeedContext';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <AuthProvider>
      <RosterProvider>
        <NeighborsProvider>
          <JobsProvider>
            <FeedProvider>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(onboarding)" />
                <Stack.Screen name="(setup)" />
                <Stack.Screen name="(tabs)" />
              </Stack>
            </FeedProvider>
          </JobsProvider>
        </NeighborsProvider>
      </RosterProvider>
    </AuthProvider>
  );
}

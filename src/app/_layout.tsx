import { useFonts } from 'expo-font';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { PlayfairDisplay_500Medium } from '@expo-google-fonts/playfair-display/500Medium';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Loading } from '@/ui/components';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SyncProvider } from '@/features/account/SyncProvider';
import { AccountProvider } from '@/features/account/AccountProvider';
import { GameProvider } from '@/services/GameProvider';
import { FriendsProvider } from '@/features/friends/FriendsProvider';
import { colors } from '@/ui/theme';
import { useReducedMotion } from '@/ui/useReducedMotion';

export { GameError as ErrorBoundary } from '@/features/profile/GameError';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const reduceMotion = useReducedMotion();
  const [ready, error] = useFonts({
    Display: PlayfairDisplay_500Medium,
    DisplayBold: PlayfairDisplay_600SemiBold,
    Body: Inter_400Regular,
    Medium: Inter_500Medium,
    Semi: Inter_600SemiBold,
  });
  if (!ready && !error) return <Loading />;
  return (
    <AccountProvider>
      <GameProvider>
        <SyncProvider>
          <FriendsProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                animation: reduceMotion ? 'none' : 'default',
                contentStyle: { backgroundColor: colors.navy },
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
              <Stack.Screen name="scout" options={{ gestureEnabled: false }} />
              <Stack.Screen name="practice-log" />
              <Stack.Screen name="team-match" />
              <Stack.Screen name="virtual-round" options={{ gestureEnabled: false }} />
              <Stack.Screen name="active-round" options={{ gestureEnabled: false }} />
            </Stack>
          </FriendsProvider>
        </SyncProvider>
      </GameProvider>
    </AccountProvider>
  );
}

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
import { memberScreens, publicScreens } from '@/features/account/access';
import { AccountProvider, useAccount } from '@/features/account/AccountProvider';
import { GameProvider } from '@/services/GameProvider';
import { FriendsProvider } from '@/features/friends/FriendsProvider';
import { colors } from '@/ui/theme';
import { useReducedMotion } from '@/ui/useReducedMotion';

export { GameError as ErrorBoundary } from '@/features/profile/GameError';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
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
            <Routes />
          </FriendsProvider>
        </SyncProvider>
      </GameProvider>
    </AccountProvider>
  );
}

function Routes() {
  const { member } = useAccount();
  const reduceMotion = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'default',
        contentStyle: { backgroundColor: colors.navy },
      }}
    >
      {publicScreens.map((name) => (
        <Stack.Screen
          key={name}
          name={name}
          options={name === 'scout' || name === 'welcome' ? { gestureEnabled: false } : undefined}
        />
      ))}
      <Stack.Protected guard={!!member}>
        {memberScreens.map((name) => (
          <Stack.Screen
            key={name}
            name={name}
            options={
              name === 'active-round' || name === 'virtual-round'
                ? { gestureEnabled: false }
                : undefined
            }
          />
        ))}
      </Stack.Protected>
    </Stack>
  );
}

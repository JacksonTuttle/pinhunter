import { Redirect } from 'expo-router';
import { gpsTestEnabled } from '@/features/profile/gpsTestEnabled';
import { onboardingPreviewEnabled } from '@/features/account/onboardingPreviewEnabled';
import { GameProvider, useGame } from '@/services/GameProvider';
import { VirtualRound } from '@/features/play/VirtualRound';

export default function VirtualRoute() {
  const { data } = useGame();
  if (!gpsTestEnabled || !onboardingPreviewEnabled) return <Redirect href="/profile" />;
  return (
    <GameProvider virtual>
      <VirtualRound bag={data.bag} home={data.profile?.home} />
    </GameProvider>
  );
}

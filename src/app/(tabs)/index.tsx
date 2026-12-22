import { Redirect } from 'expo-router';
import HomeScreen from '@/features/home/HomeScreen';
import { useGame } from '@/services/GameProvider';
import { useAccount } from '@/features/account/AccountProvider';
import { initialProgress } from '@/services/progress';
export default function HomeRoute() {
  const { data } = useGame();
  const { member, verificationPrompt } = useAccount();
  if (verificationPrompt && member && !member.verified && !data.active)
    return <Redirect href="/account" />;
  // Only a genuinely new guest installation enters onboarding. Old saves,
  // restored accounts and direct links to play always keep their own flow.
  if (!member && data === initialProgress) return <Redirect href="/welcome" />;
  return <HomeScreen />;
}

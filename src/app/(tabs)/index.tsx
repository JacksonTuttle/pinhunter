import { Redirect } from 'expo-router';
import HomeScreen from '@/features/home/HomeScreen';
import { useGame } from '@/services/GameProvider';
import { useAccount } from '@/features/account/AccountProvider';
import { initialProgress } from '@/services/progress';
export default function HomeRoute() {
  const { data } = useGame();
  const { member, verificationPrompt, signedOut } = useAccount();
  if (verificationPrompt && member && !member.verified && !data.active)
    return <Redirect href="/account" />;
  if (!member && (signedOut || data === initialProgress)) return <Redirect href="/welcome" />;
  return <HomeScreen />;
}

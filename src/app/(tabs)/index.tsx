import { Redirect } from 'expo-router';
import HomeScreen from '@/features/home/HomeScreen';
import { useGame } from '@/services/GameProvider';
import { useAccount } from '@/features/account/AccountProvider';
import Welcome from '@/features/account/Welcome';
export default function HomeRoute() {
  const { data } = useGame();
  const { member, verificationPrompt } = useAccount();
  if (!member) return <Welcome />;
  if (verificationPrompt && !member.verified && !data.active) return <Redirect href="/account" />;
  return <HomeScreen />;
}

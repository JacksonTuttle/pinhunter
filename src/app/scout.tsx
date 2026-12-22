import { Redirect } from 'expo-router';
import { useGame } from '@/services/GameProvider';
import Scout from '@/features/terrain/Scout';
export default function ScoutRoute() {
  const { data } = useGame();
  return data.active?.tournament ? <Redirect href="/play" /> : <Scout />;
}

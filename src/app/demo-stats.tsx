import { Redirect } from 'expo-router';
import { DemoStats } from '@/features/stats/StatsScreen';
export default function DemoRoute() {
  return __DEV__ ? <DemoStats /> : <Redirect href="/stats" />;
}

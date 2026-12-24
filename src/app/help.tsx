import { useLocalSearchParams } from 'expo-router';
import { HelpScreen } from '@/features/profile/HelpScreen';

export default function Help() {
  const { policy, report } = useLocalSearchParams<{ policy?: string; report?: string }>();
  return <HelpScreen policy={policy === '1'} report={report === 'friends'} />;
}

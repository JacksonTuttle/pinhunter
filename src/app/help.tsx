import { useLocalSearchParams } from 'expo-router';
import { HelpScreen } from '@/features/profile/HelpScreen';

export default function Help() {
  const { policy } = useLocalSearchParams<{ policy?: string }>();
  return <HelpScreen policy={policy === '1'} />;
}

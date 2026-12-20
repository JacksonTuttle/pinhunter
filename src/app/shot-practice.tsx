import { Redirect } from 'expo-router';
import { ShotPractice } from '@/features/play/GpsTracker';

export default function PracticeRoute() {
  return __DEV__ ? <ShotPractice /> : <Redirect href="/play" />;
}

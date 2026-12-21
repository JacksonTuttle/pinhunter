import { Redirect } from 'expo-router';
import { gpsTestEnabled } from '@/features/profile/gpsTestEnabled';
import { GpsTestScreen } from '@/features/profile/GpsTestScreen';

export default function GpsTestRoute() {
  return gpsTestEnabled ? <GpsTestScreen /> : <Redirect href="/profile" />;
}

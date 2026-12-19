import * as Location from 'expo-location';
import type { Coordinates } from '@/features/courses/catalog';

export async function locateForCourses(): Promise<Coordinates | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Location timeout')), 12000);
      }),
    ]);
    const { latitude, longitude } = result.coords;
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180 ||
      Date.now() - result.timestamp > 300000
    )
      throw new Error('Location unavailable');
    return { latitude, longitude };
  } finally {
    clearTimeout(timer);
  }
}

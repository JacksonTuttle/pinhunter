import * as Location from 'expo-location';
import type { Coordinates } from '@/features/courses/catalog';

export async function locateForCourses(ask = true): Promise<Coordinates | null> {
  const { granted } = await (ask
    ? Location.requestForegroundPermissionsAsync()
    : Location.getForegroundPermissionsAsync());
  if (!granted) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Expo's web provider otherwise accepts a cached fix of any age, even on refresh.
    const options = { accuracy: Location.Accuracy.Balanced, maximumAge: 0 };
    const result = await Promise.race([
      Location.getCurrentPositionAsync(options),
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
      !Number.isFinite(result.timestamp) ||
      result.timestamp > Date.now() + 5000 ||
      Date.now() - result.timestamp > 300000
    )
      throw new Error('Location unavailable');
    return { latitude, longitude };
  } finally {
    clearTimeout(timer);
  }
}

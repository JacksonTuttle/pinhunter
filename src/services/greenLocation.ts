import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type { Fix } from '@/features/play/greenDistance';

type Problem = 'denied' | 'unavailable';
// The caller owns one foreground subscription and may stop while permission is pending.
export function watchGreenLocation(receive: (fix: Fix) => void, fail: (reason: Problem) => void) {
  let closed = false;
  let remove: (() => void) | undefined;
  function stop() {
    closed = true;
    remove?.();
    remove = undefined;
  }
  function error(problem: Problem) {
    if (closed) return;
    // Temporary outages can be followed by good fixes on the same subscription.
    if (problem === 'denied') stop();
    fail(problem);
  }
  function next({
    coords,
    timestamp,
  }: {
    coords: Pick<Fix, 'latitude' | 'longitude' | 'accuracy'>;
    timestamp: number;
  }) {
    if (!closed)
      receive({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        timestamp,
      });
  }
  async function start() {
    if (Platform.OS === 'web') {
      const geo = navigator.geolocation;
      if (!geo) return error('unavailable');
      const id = geo.watchPosition(next, (e) => error(e.code === 1 ? 'denied' : 'unavailable'), {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 20000,
      });
      if (closed) geo.clearWatch(id);
      else remove = () => geo.clearWatch(id);
      return;
    }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (closed) return;
    if (!permission.granted) return error('denied');
    const subscription = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Highest, distanceInterval: 0, timeInterval: 2000 },
      next,
      () => error('unavailable'),
    );
    if (closed) subscription.remove();
    else remove = () => subscription.remove();
  }
  void start().catch(() => error('unavailable'));
  return stop;
}

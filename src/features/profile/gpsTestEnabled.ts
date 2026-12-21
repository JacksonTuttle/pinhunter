// The internal EAS preview runs a release bundle with __DEV__ off.
export const gpsTestEnabled = __DEV__ || process.env.EXPO_PUBLIC_GPS_TEST === '1';

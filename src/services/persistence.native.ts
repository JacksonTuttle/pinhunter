import * as Firebase from 'firebase/auth';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { sessionStorage } from './secureSession';
const storage = sessionStorage(
  {
    read: (key) => SecureStore.getItemAsync(key),
    write: (key, value) =>
      SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
    remove: (key) => SecureStore.deleteItemAsync(key),
  },
  (key) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, key),
);
// Metro resolves the RN entry. The default TS declarations describe the web entry.
const native = Firebase as typeof Firebase & {
  getReactNativePersistence: (adapter: typeof storage) => Firebase.Persistence;
};
export const accountPersistence = () => native.getReactNativePersistence(storage);

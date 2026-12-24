import { Redirect } from 'expo-router';
import { sharedLogin } from '@/services/accounts';
import FriendsScreen from '@/features/friends/FriendsScreen';
export default function FriendsRoute() {
  return __DEV__ || sharedLogin ? <FriendsScreen /> : <Redirect href="/events" />;
}

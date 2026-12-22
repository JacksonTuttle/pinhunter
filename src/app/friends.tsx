import { Redirect } from 'expo-router';
import FriendsScreen from '@/features/friends/FriendsScreen';
export default function FriendsRoute() {
  return __DEV__ ? <FriendsScreen /> : <Redirect href="/events" />;
}

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { isPersonal } from '@/features/play/golf';
import { useGame } from '@/services/GameProvider';
import type { Friends, Link, Member } from '@/services/friends';

export function canTestAccounts() {
  return (
    __DEV__ &&
    (Platform.OS === 'web'
      ? typeof window !== 'undefined' &&
        ['localhost', '127.0.0.1'].includes(window.location.hostname)
      : !!process.env.EXPO_PUBLIC_FRIENDS_EMULATOR_HOST)
  );
}

let attemptId = 0;
async function client() {
  if (!__DEV__) throw new Error('Unavailable');
  const { connectFriends } = await import('@/services/friends');
  // A delayed sign-in must never replace a different golfer on a later attempt.
  return connectFriends('friends-' + ++attemptId, process.env.EXPO_PUBLIC_FRIENDS_EMULATOR_HOST);
}
interface Account {
  member: Member;
  api: Friends;
}
function useNetwork() {
  const { data } = useGame();
  const [account, setAccount] = useState<Account | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [share, setShare] = useState(false);
  const [offline, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const playing =
    !!account && share && foreground && !!data.active?.card && isPersonal(data.active);
  useEffect(() => {
    if (!account) return;
    const listener = AppState.addEventListener('change', (state) =>
      setForeground(state === 'active'),
    );
    return () => listener.remove();
  }, [account]);
  useEffect(() => {
    if (!account || !foreground) return;
    return account.api.subscribe(
      (next) => {
        setLinks(next);
        fail(false);
      },
      () => {
        setLinks([]);
        fail(true);
      },
    );
  }, [account, attempt, foreground]);
  useEffect(() => {
    if (!account || !playing) return;
    const beat = () => void account.api.presence(true).catch(() => fail(true));
    beat();
    const timer = setInterval(beat, 60000);
    return () => {
      clearInterval(timer);
      void account.api.presence(false).catch(() => {});
    };
  }, [account, playing, attempt]);
  async function login(email: string, password: string, name?: string) {
    const api = await client();
    try {
      const member = await api.login(email, password, name);
      setAccount({ member, api });
    } catch (error) {
      void api.dispose().catch(() => {});
      throw error;
    }
  }
  async function logout() {
    if (!account) return;
    // Local sign-out must also work when the emulator has disconnected.
    if (share)
      await Promise.race([
        account.api.presence(false).catch(() => {}),
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
    setShare(false);
    setLinks([]);
    fail(false);
    setAccount(null);
    await account.api.logout();
    void account.api.dispose().catch(() => {});
  }
  return {
    account,
    foreground,
    login,
    logout,
    links,
    share,
    setShare,
    offline,
    retry: () => retry((n) => n + 1),
  };
}
const Context = createContext<ReturnType<typeof useNetwork> | null>(null);
export function FriendsProvider({ children }: { children: ReactNode }) {
  const network = useNetwork();
  return <Context.Provider value={network}>{children}</Context.Provider>;
}
export function useFriends() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing friends provider');
  return value;
}

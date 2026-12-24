import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'expo-router';
import { accounts, sharedLogin } from '@/services/accounts';
import { useAccount } from '@/features/account/AccountProvider';
import { AppState, Platform } from 'react-native';
import { liveScore } from './leaderboardModel';
import { isPersonal } from '@/features/play/golf';
import { useGame } from '@/services/GameProvider';
import type { Friends, Link, Member, Social } from '@/services/friends';

export function canTestAccounts() {
  return (
    !sharedLogin &&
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
  api: Social;
  test?: Friends;
}
function useNetwork() {
  const { data } = useGame();
  const path = usePathname();
  const { member } = useAccount();
  const prefix = sharedLogin && member?.verified ? member.prefix : undefined;
  const [loaded, mark] = useState<string>();
  const checking = !!prefix && loaded !== prefix;
  const [closing, retire] = useState(false);
  const [reload, request] = useState(0);
  const [account, setAccount] = useState<Account | null>(null);
  const [links, setLinks] = useState<Link[] | null>(null);
  const [share, changeShare] = useState(false);
  const [live, setLive] = useState(false);
  function setShare(enabled: boolean) {
    changeShare(enabled);
    if (!enabled) setLive(false);
  }
  const [offline, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  useEffect(() => {
    if (!prefix) return;
    let current = true;
    const api = accounts().social(prefix);
    api.profile().then(
      (who) => {
        if (!current) return;
        if (who) setAccount({ member: who, api });
        fail(false);
        mark(prefix);
      },
      (e) => {
        if (current) {
          fail(true);
          retire(e instanceof Error && e.message === 'closing');
          mark(prefix);
        }
      },
    );
    return () => {
      current = false;
    };
  }, [prefix, reload]);
  async function join(handle: string, name: string) {
    if (!prefix || account || checking) throw Error('Verification required');
    const api = accounts().social(prefix);
    const who = await api.join(handle, name);
    setAccount({ api, member: who });
    fail(false);
  }
  const playing =
    !!account &&
    share &&
    foreground &&
    !!data.active?.card &&
    isPersonal(data.active) &&
    !data.active.scores.some((s) => s.shots?.length);
  const score = playing && live ? liveScore(data.active) : undefined;
  const holes = score?.holes,
    through = score?.through,
    relative = score?.relative;
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setLinks(null);
      setForeground(state === 'active');
    });
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!account || !foreground || (sharedLogin && !['/', '/events', '/friends'].includes(path)))
      return;
    const unsubscribe = account.api.subscribe(
      (next) => {
        setLinks(next);
        fail(false);
      },
      () => {
        setLinks(null);
        fail(true);
      },
      sharedLogin ? (path === '/' ? 120000 : 60000) : 5000,
    );
    return () => {
      unsubscribe();
      setLinks(null);
    };
  }, [account, attempt, foreground, path]);
  useEffect(() => {
    if (!account || !playing) return;
    const beat = () =>
      void account.api
        .presence(
          true,
          holes && through && relative !== undefined ? { holes, through, relative } : undefined,
        )
        .catch(() => fail(true));
    beat();
    const timer = setInterval(beat, 60000);
    return () => {
      clearInterval(timer);
    };
  }, [account, playing, attempt, holes, through, relative]);
  useEffect(() => {
    if (!account || !playing) return;
    return () => {
      void account.api.presence(false).catch(() => {});
    };
  }, [account, playing]);
  async function login(email: string, password: string, name?: string) {
    const api = await client();
    try {
      const member = await api.login(email, password, name);
      setAccount({ member, api, test: api });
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
    setLinks(null);
    fail(false);
    setAccount(null);
    if (account.test) {
      await account.test.logout();
      void account.test.dispose().catch(() => {});
    }
  }
  return {
    account,
    foreground,
    login,
    logout,
    loadingLinks: !!account && !links && !offline,
    links: foreground && links ? links : [],
    join,
    checking,
    closing,
    verified: !!prefix,
    share,
    setShare,
    live,
    setLive,
    offline,
    retry: () => {
      if (sharedLogin && !account) {
        mark(undefined);
        request((n) => n + 1);
      } else retry((n) => n + 1);
    },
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

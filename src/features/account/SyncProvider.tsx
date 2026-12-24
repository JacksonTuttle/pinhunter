import { useGlobalSearchParams, usePathname } from 'expo-router';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { accounts } from '@/services/accounts';
import { useGame } from '@/services/GameProvider';
import {
  archive,
  ArchiveFull,
  applyArchive,
  encodeArchive,
  readArchive,
  SyncConflict,
  type Resolution,
} from '@/services/accountData';
import { useAccount } from './AccountProvider';

const messages = {
  waiting: 'Saving on this device…',
  offline: 'Saved here. Connect and try again.',
  syncing: 'Syncing your game…',
  done: 'Synced',
  active: 'Sync resumes after your round.',
  verify: 'Verify your email to start sync.',
  full: 'Sync limit reached. Export your scorecards to keep a copy.',
  conflict:
    'Two devices edited the same data. Choose which version to keep for conflicting changes.',
  error: 'Couldn’t sync this save. Your local copy is still here.',
};
type Status = keyof typeof messages;
type Choice = { resolution: Resolution; revision: number };
type State = {
  label: string;
  status: Status;
  retry: (choice?: Resolution) => void;
  busy: boolean;
  setCorrecting: (open: boolean) => void;
};
const SyncContext = createContext<State | null>(null);
export function useSync() {
  const sync = useContext(SyncContext);
  if (!sync) throw Error('Missing sync provider');
  return sync;
}
export function SyncProvider({ children }: { children: ReactNode }) {
  const { member } = useAccount();
  const path = usePathname();
  const { summary } = useGlobalSearchParams<{ summary?: string }>();
  // A finish opens the summary immediately. Back it up while the golfer reads it.
  const [correcting, setCorrecting] = useState(false);
  const editing =
    ['/edit-profile', '/bag', '/round-backups'].includes(path) ||
    (path === '/scorecard' && (summary !== '1' || correcting));
  const { data, commit, saved, saveError } = useGame();
  const [status, set] = useState<Status>('waiting');
  const [synced, setSynced] = useState<typeof data>();
  const [revision, conflict] = useState<number>();
  const [foreground, focus] = useState(AppState.currentState === 'active');
  const [attempt, request] = useState(0);
  const running = useRef(false);
  const choice = useRef<Choice | undefined>(undefined);
  const prefix = member?.prefix;
  const verified = member?.verified;
  useEffect(() => {
    if (!prefix) return;
    const sub = AppState.addEventListener('change', (s) => focus(s === 'active'));
    return () => sub.remove();
  }, [prefix]);
  const execute = useEffectEvent(async (prefix: string, current: () => boolean) => {
    if (running.current) return;
    running.current = true;
    const decision = choice.current;
    choice.current = undefined;
    set('syncing');
    try {
      const key = prefix + 'baseline';
      const text = await AsyncStorage.getItem(key);
      const base = text === null ? { rounds: [] } : readArchive(text);
      const local = archive(data);
      const snapshot = encodeArchive(local);
      if (!current()) return;
      const merged = await accounts().sync(prefix, base, local, decision);
      if (!current()) return;
      const next = encodeArchive(merged);
      if (next !== snapshot) {
        const ok = await commit((d) => (d === data ? applyArchive(d, merged) : d));
        if (!ok) throw Error('Local save failed');
      }
      await AsyncStorage.setItem(key, next);
      if (current()) {
        setSynced(data);
        set('done');
        conflict(undefined);
      }
    } catch (error) {
      if (!current()) return;
      if (error instanceof SyncConflict && error.revision !== undefined) {
        conflict(error.revision);
        set('conflict');
      } else {
        const offline =
          error instanceof Error &&
          'code' in error &&
          ['unavailable', 'deadline-exceeded', 'auth/network-request-failed'].includes(
            String(error.code),
          );
        set(error instanceof ArchiveFull ? 'full' : offline ? 'offline' : 'error');
        return offline;
      }
    } finally {
      running.current = false;
      if (!current()) request((n) => n + 1);
    }
  });
  useEffect(() => {
    if (!prefix || !verified || !saved || !foreground || editing || data.active) return;
    let live = true;
    const delays = [5000, 20000, 60000];
    let timer: ReturnType<typeof setTimeout>;
    async function trySync() {
      const offline = await execute(prefix!, () => live);
      const delay = delays.shift();
      if (live && offline && delay) timer = setTimeout(trySync, delay);
    }
    timer = setTimeout(trySync, 600);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [prefix, verified, saved, foreground, editing, data, attempt]);
  function retry(resolution?: Resolution) {
    choice.current = resolution && revision !== undefined ? { resolution, revision } : undefined;
    set('waiting');
    request((n) => n + 1);
  }
  const state: Status = saveError
    ? 'error'
    : !verified
      ? 'verify'
      : data.active
        ? 'active'
        : !saved || (status === 'done' && synced !== data)
          ? 'waiting'
          : status;
  return (
    <SyncContext.Provider
      value={{
        status: state,
        label: messages[state],
        retry,
        setCorrecting,
        busy: !!prefix && (state === 'syncing' || state === 'waiting' || !saved),
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

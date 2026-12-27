import { profileView, type ProfileView } from '@/features/account/profileIdentity';
import { useAccount } from '@/features/account/AccountProvider';
import { courseIndex } from '@/features/play/golf';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useRef,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Loading, Txt, styles } from '@/ui/components';
import { SheetNotice } from '@/ui/Sheet';
import { colors, space } from '@/ui/theme';
import { saveCompletedRound, type Progress } from './progress';
import { problemKind } from './diagnostics';
import { localRepository } from './recovery';

function openGame(prefix: string | null) {
  const repository = localRepository({
    getItem: (key) =>
      prefix === null ? Promise.resolve(null) : AsyncStorage.getItem(prefix + key),
    setItem: (key, value) =>
      prefix === null ? Promise.resolve() : AsyncStorage.setItem(prefix + key, value),
  });
  return { ...repository, copies: { read: repository.savedCopy, save: repository.checkpoint } };
}
type Repository = ReturnType<typeof openGame>;
// Older guest data is available only to the signed-in import flow.
export const guestGame = openGame('');
const GameContext = createContext<
  | (ProfileView & {
      virtual: boolean;
      saved: boolean;
      roundCopies: Repository['copies'];
      update: Dispatch<SetStateAction<Progress>>;
      finishRound: (id: string) => Promise<boolean>;
      commit: (change: (data: Progress) => Progress) => Promise<boolean>;
      saveError: boolean;
      gpsRound: string | null;
      setGpsRound: (id: string | null) => void;
    })
  | null
>(null);

export function GameProvider({
  children,
  virtual = false,
}: {
  children: ReactNode;
  virtual?: boolean;
}) {
  const { member } = useAccount();
  const [repository] = useState(() =>
    openGame(member ? member.prefix + (virtual ? 'virtual:' : '') : null),
  );
  const [data, setData] = useState<Progress | null>(null);
  const [failed, setFailed] = useState(false);
  const [backup, setBackup] = useState<Progress | null>(null);
  const [restoring, setRestoring] = useState(false);
  const restoringNow = useRef(false);
  const [restoreError, setRestoreError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    repository
      .read()
      .then((value) => {
        if (current) setData(value);
      })
      .catch(async () => {
        const copy = await repository.available().catch(() => null);
        if (current) {
          setBackup(copy);
          setFailed(true);
        }
      });
    return () => {
      current = false;
    };
  }, [attempt, repository]);
  if (!data) {
    if (!failed) return <Loading label="Opening saved rounds" />;
    return (
      <SafeAreaView style={styles.screen}>
        <ScrollView
          contentContainerStyle={[
            styles.group,
            { padding: space.xl, flexGrow: 1, justifyContent: 'center' },
          ]}
        >
          <Txt variant="heading">Couldn’t read local scores</Txt>
          <Txt>
            Your saved data has been left untouched. Try again before starting another round.
          </Txt>
          {backup && (
            <>
              <Txt>
                Backup on this device · {backup.rounds.length} saved rounds
                {backup.active
                  ? ' · Hole ' +
                    (courseIndex(backup.active, backup.active.index) + 1) +
                    ' in progress'
                  : ''}
                . Restoring keeps a copy of the unreadable file. Recent edits may be missing.
              </Txt>
              <Button
                disabled={restoring}
                label={restoring ? 'Restoring…' : 'Restore local backup'}
                onPress={async () => {
                  if (restoringNow.current) return;
                  restoringNow.current = true;
                  setRestoring(true);
                  try {
                    setData(await repository.restore(backup));
                  } catch {
                    restoringNow.current = false;
                    setRestoreError(true);
                    setRestoring(false);
                  }
                }}
              />
              {restoreError && (
                <Txt accessibilityRole="alert">Couldn’t restore. Check free space and retry.</Txt>
              )}
            </>
          )}
          <Button
            disabled={restoring}
            label="Retry"
            secondary={!!backup}
            onPress={() => {
              if (restoringNow.current) return;
              setFailed(false);
              setRestoreError(false);
              retry((n) => n + 1);
            }}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <Session virtual={virtual} repository={repository} initial={data}>
      {children}
    </Session>
  );
}

function Session({
  virtual,
  initial,
  children,
  repository,
}: {
  virtual: boolean;
  repository: Repository;
  initial: Progress;
  children: ReactNode;
}) {
  const [data, update] = useState(initial);
  const { member } = useAccount();
  const view = useMemo(() => profileView(data, member), [data, member]);
  const [gpsRound, setGpsRound] = useState<string | null>(null);
  const [saveFailure, setSaveError] = useState<false | ReturnType<typeof problemKind>>(false);
  const saveError = !!saveFailure;
  const [noticeInSheet, setNoticeInSheet] = useState(false);
  // Recommit a replay through the same serialized queue as a normal edit.
  // Keep sync and sign-out gated until the primary save actually succeeds.
  const [savedData, record] = useState<Progress | null>(() =>
    repository.needsSave() ? null : initial,
  );
  const persisted = useRef(savedData);
  const finishing = useRef(false);
  useEffect(() => {
    if (data === persisted.current) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const delays = [1500, 5000];
    async function save() {
      try {
        await repository.write(data);
        if (!current) return;
        persisted.current = data;
        record(data);
        setSaveError(false);
      } catch (error) {
        if (!current) return;
        const issue = problemKind(error);
        setSaveError(issue);
        const delay = delays.shift();
        if (delay && issue !== 'Storage full') {
          timer = setTimeout(() => {
            // Never queue an old draft behind a finish, discard or newer edit.
            if (current && !finishing.current && persisted.current !== data) void save();
          }, delay);
        }
      }
    }
    void save();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [data, repository]);

  useEffect(() => {
    if (!saveError) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !finishing.current) update((d) => ({ ...d }));
    });
    return () => sub.remove();
  }, [saveError]);

  async function commit(change: (current: Progress) => Progress) {
    if (finishing.current) return false;
    finishing.current = true;
    try {
      const next = change(data);
      await repository.write(next);
      persisted.current = next;
      record(next);
      setSaveError(false);
      update((current) => {
        if (current === data) return next;
        // A concurrent local edit may have replaced the selected card.
        try {
          return change(current);
        } catch {
          return current;
        }
      });
      return true;
    } catch {
      return false;
    } finally {
      finishing.current = false;
    }
  }
  async function finishRound(id: string) {
    if (finishing.current || data.active?.id !== id) return false;
    finishing.current = true;
    try {
      const next = await saveCompletedRound(repository, data, id);
      persisted.current = next;
      record(next);
      setSaveError(false);
      update(next);
      return true;
    } catch {
      return false;
    } finally {
      finishing.current = false;
    }
  }

  const notice = saveError && (
    <View style={[styles.row, { flexWrap: 'wrap', paddingVertical: space.sm }]}>
      <Txt accessibilityRole="alert" color={colors.danger} style={{ flexBasis: 156, flexGrow: 1 }}>
        {saveFailure === 'Storage full'
          ? 'Storage is full. Keep PinTheory open, free up space and retry.'
          : 'Changes aren’t saved. Keep PinTheory open.'}
      </Txt>
      <View style={{ flexGrow: 1 }}>
        <Button label="Retry save" secondary onPress={() => update((d) => ({ ...d }))} />
      </View>
    </View>
  );
  return (
    <GameContext.Provider
      value={{
        virtual,
        ...view,
        saved: savedData === data,
        roundCopies: repository.copies,
        update,
        commit,
        finishRound,
        saveError,
        gpsRound,
        setGpsRound,
      }}
    >
      <SheetNotice.Provider value={saveError ? { notice, setVisible: setNoticeInSheet } : null}>
        {children}
      </SheetNotice.Provider>
      {saveError && !noticeInSheet && (
        <SafeAreaView
          edges={['bottom']}
          style={{ backgroundColor: colors.slate, paddingHorizontal: space.lg }}
        >
          {notice}
        </SafeAreaView>
      )}
    </GameContext.Provider>
  );
}

export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error('GameProvider is missing');
  return game;
}

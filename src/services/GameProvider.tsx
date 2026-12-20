import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Loading, Txt, styles } from '@/ui/components';
import { SheetNotice } from '@/ui/Sheet';
import { colors, space } from '@/ui/theme';
import { createRepository, saveCompletedRound, type Progress } from './progress';

const repository = createRepository(AsyncStorage);
const GameContext = createContext<{
  data: Progress;
  update: Dispatch<SetStateAction<Progress>>;
  finishRound: (id: string) => Promise<boolean>;
  saveError: boolean;
} | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Progress | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    repository
      .read()
      .then((value) => {
        if (current) setData(value);
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [attempt]);
  if (!data) {
    if (!failed) return <Loading label="Opening saved rounds" />;
    return (
      <SafeAreaView
        style={[styles.screen, styles.group, { padding: 24, justifyContent: 'center' }]}
      >
        <Txt variant="heading">Couldn’t read local scores</Txt>
        <Txt>Your saved data has been left untouched. Try again before starting another round.</Txt>
        <Button
          label="Retry"
          onPress={() => {
            setFailed(false);
            retry((n) => n + 1);
          }}
        />
      </SafeAreaView>
    );
  }
  return <Session initial={data}>{children}</Session>;
}

function Session({ initial, children }: { initial: Progress; children: ReactNode }) {
  const [data, update] = useState(initial);
  const [saveError, setSaveError] = useState(false);
  const [noticeInSheet, setNoticeInSheet] = useState(false);
  const persisted = useRef(initial);
  const finishing = useRef(false);
  useEffect(() => {
    if (data === persisted.current) return;
    let current = true;
    repository
      .write(data)
      .then(() => {
        if (current) {
          persisted.current = data;
          setSaveError(false);
        }
      })
      .catch(() => {
        if (current) setSaveError(true);
      });
    return () => {
      current = false;
    };
  }, [data]);

  async function finishRound(id: string) {
    if (finishing.current || data.active?.id !== id) return false;
    finishing.current = true;
    try {
      const next = await saveCompletedRound(repository, data, id);
      persisted.current = next;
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
        Changes aren’t saved. Keep PinHunter open.
      </Txt>
      <View style={{ flexGrow: 1 }}>
        <Button label="Retry save" secondary onPress={() => update((d) => ({ ...d }))} />
      </View>
    </View>
  );
  return (
    <GameContext.Provider value={{ data, update, finishRound, saveError }}>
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

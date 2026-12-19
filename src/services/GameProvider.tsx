import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { samples } from '@/data/mock';
import { Button, Loading, Txt, styles } from '@/ui/components';
import { colors } from '@/ui/theme';
import { createRepository, type Progress } from './progress';

const repository = createRepository(AsyncStorage);
const GameContext = createContext<{
  data: Progress;
  update: Dispatch<SetStateAction<Progress>>;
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
    if (!failed) return <Loading />;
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
  useEffect(() => {
    if (data === initial) return;
    let current = true;
    repository
      .write(data)
      .then(() => {
        if (current) setSaveError(false);
      })
      .catch(() => {
        if (current) setSaveError(true);
      });
    return () => {
      current = false;
    };
  }, [data, initial]);

  return (
    <GameContext.Provider value={{ data, update }}>
      {children}
      {saveError && (
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.slate, padding: 12 }}>
          <Txt color={colors.danger}>Changes aren’t saved. Keep the app open.</Txt>
          <Button label="Retry save" onPress={() => update((d) => ({ ...d }))} />
        </SafeAreaView>
      )}
    </GameContext.Provider>
  );
}

export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error('GameProvider is missing');
  return { ...game, rounds: [...game.data.rounds, ...samples] };
}

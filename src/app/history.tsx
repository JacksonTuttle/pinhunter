import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Button, Options, Screen, Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import {
  historyCards,
  roundSelection,
  sources,
  type Source,
  type Period,
} from '@/features/play/history';
import { useGame } from '@/services/GameProvider';
import { useRoundLaunch } from '@/features/play/useRoundLaunch';
import { RoundList } from '@/features/play/RoundList';

const filters = ['All', '18 holes', '9 holes'] as const;
export default function History() {
  const { data } = useGame();
  const { launch, resumeLabel } = useRoundLaunch();
  const {
    demo,
    length,
    period: initialPeriod,
  } = useLocalSearchParams<{
    demo?: string;
    length?: string;
    period?: string;
  }>();
  const [source, setSource] = useState<Source>(__DEV__ && demo === '1' ? 'Demo' : 'My rounds');
  const [filter, setFilter] = useState<(typeof filters)[number]>(
    length === '9' ? '9 holes' : length === '18' ? '18 holes' : 'All',
  );
  const [period, setPeriod] = useState<Period>(
    initialPeriod === 'Last 5' || initialPeriod === 'Last 10' ? initialPeriod : 'All',
  );
  const available = historyCards(data.rounds, source, period);
  const rounds = roundSelection(
    available,
    filter === 'All' ? 'All' : filter === '9 holes' ? 9 : 18,
    period,
  );
  function clear() {
    setPeriod('All');
    setFilter('All');
  }
  return (
    <Screen title="Round history" compactTitle="History" demo={source === 'Demo'} back>
      {__DEV__ && (
        <Options
          options={sources}
          selected={source}
          onSelect={(next) => {
            if (next !== source) {
              setSource(next);
              setPeriod('All');
            }
          }}
        />
      )}
      <Options options={filters} selected={filter} onSelect={setFilter} />
      {period !== 'All' && (
        <View style={[styles.between, { flexWrap: 'wrap' }]}>
          <Txt variant="strong">{period} rounds</Txt>
          <Tap onPress={() => setPeriod('All')} style={{ justifyContent: 'center' }}>
            <Txt color={c.lightGold} variant="strong">
              Show all
            </Txt>
          </Tap>
        </View>
      )}
      {source === 'Demo' && <Txt color={c.secondary}>Sample scorecards are read-only.</Txt>}
      {rounds.length ? (
        <RoundList rounds={rounds} />
      ) : (
        <View style={styles.group}>
          <Txt color={c.secondary}>
            {available.length ? 'No rounds for this length yet.' : 'No rounds saved here yet.'}
          </Txt>
          {available.length ? (
            <Button secondary label="Show all lengths" onPress={clear} />
          ) : (
            <Button
              label={data.active ? resumeLabel : 'Go to Play'}
              onPress={() => (data.active ? launch() : router.navigate('/play'))}
            />
          )}
        </View>
      )}
    </Screen>
  );
}

import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Options, Screen, Txt } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { roundHistory, sources, type Source } from '@/features/play/history';
import { useGame } from '@/services/GameProvider';
import { RoundList } from '@/features/play/RoundList';

const filters = ['All', '18 holes', '9 holes'] as const;
export default function History() {
  const { data } = useGame();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const [source, setSource] = useState<Source>(demo === '1' ? 'Demo' : 'My rounds');
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  const rounds = roundHistory(data.rounds, source).filter(
    (r) => filter === 'All' || filter === r.scores.length + ' holes',
  );
  return (
    <Screen title="Round history" demo={source === 'Demo'} back>
      <Options options={sources} selected={source} onSelect={setSource} />
      <Options options={filters} selected={filter} onSelect={setFilter} />
      {source === 'Practice' && (
        <Txt color={c.secondary}>
          Mark a round as practice on its scorecard to keep it here and out of your stats.
        </Txt>
      )}
      {source === 'Demo' && <Txt color={c.secondary}>Sample scorecards are read-only.</Txt>}
      {rounds.length ? (
        <RoundList rounds={rounds} />
      ) : (
        <Txt color={c.secondary}>
          {filter === 'All' ? 'No rounds saved here yet.' : 'No rounds for this length yet.'}
        </Txt>
      )}
    </Screen>
  );
}

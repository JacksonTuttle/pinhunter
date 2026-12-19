import { useState } from 'react';
import { Options, Screen } from '@/ui/components';
import { useGame } from '@/services/GameProvider';
import { RoundList } from '@/features/play/RoundList';

const filters = ['All', '18 holes', '9 holes'] as const;
export default function History() {
  const { rounds } = useGame();
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  return (
    <Screen title="Round history" subtitle="Your rounds and demo scorecards" back>
      <Options options={filters} selected={filter} onSelect={setFilter} />
      <RoundList
        rounds={rounds.filter((r) => filter === 'All' || filter === r.scores.length + ' holes')}
      />
    </Screen>
  );
}

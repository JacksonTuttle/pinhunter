import { useState } from 'react';
import { Correction } from '@/features/play/ScoreEntry';
import { useLocalSearchParams } from 'expo-router';
import { Scorecard } from '@/features/play/Scorecard';
import { courseFor, dateLabel, correctScore } from '@/features/play/golf';
import { useGame } from '@/services/GameProvider';
import { Screen, Txt } from '@/ui/components';

export default function RoundDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, rounds, update } = useGame();
  const [editing, setEditing] = useState<number | null>(null);
  const local = data.rounds.some((r) => r.id === id);
  const close = () => setEditing(null);
  const round = rounds.find((r) => r.id === id);
  return (
    <Screen title={courseFor(round?.card).name} subtitle="Scorecard" back>
      {round ? (
        <>
          <Txt variant="strong">
            {dateLabel(round.date)} · {round.scores.length} holes ·{' '}
            {local ? 'Your round' : 'Demo round'}
          </Txt>
          <Scorecard round={round} onEdit={local ? setEditing : undefined} />
          {local && editing !== null && (
            <Correction
              selected={round.card}
              index={editing}
              initial={round.scores[editing]!}
              cancel={close}
              save={(score) => {
                update((d) => ({
                  ...d,
                  rounds: d.rounds.map((r) => (r.id === id ? correctScore(r, editing, score) : r)),
                }));
                close();
              }}
            />
          )}
        </>
      ) : (
        <Txt>Round unavailable on this device.</Txt>
      )}
    </Screen>
  );
}

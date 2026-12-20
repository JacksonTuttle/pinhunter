import { useState } from 'react';
import { Correction } from '@/features/play/ScoreEntry';
import { router, useLocalSearchParams } from 'expo-router';
import { Scorecard } from '@/features/play/Scorecard';
import {
  courseFor,
  courseIndex,
  roundLabel,
  dateLabel,
  correctScore,
  isDemo,
} from '@/features/play/golf';
import { findScorecard } from '@/features/play/history';
import { PracticeToggle } from '@/features/play/PracticeToggle';
import { useGame } from '@/services/GameProvider';
import { Button, Screen, Txt } from '@/ui/components';

export default function RoundDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, update } = useGame();
  const [editing, setEditing] = useState<number | null>(null);
  const round = findScorecard(data.rounds, id);
  const local = round && !isDemo(round);
  const close = () => setEditing(null);
  return (
    <Screen
      title={round ? courseFor(round.card).name : 'Scorecard unavailable'}
      subtitle={round ? 'Scorecard' : undefined}
      back
      demo={!!round && !local}
    >
      {round ? (
        <>
          <Txt variant="strong">
            {dateLabel(round.date)} · {roundLabel(round)} ·{' '}
            {local ? (data.profile?.name ?? 'Your round') : 'Demo round'}
          </Txt>
          {local && (
            <PracticeToggle
              practice={!!round.practice}
              change={(practice) =>
                update((d) => ({
                  ...d,
                  rounds: d.rounds.map((r) => (r.id === id ? { ...r, practice } : r)),
                }))
              }
            />
          )}
          <Scorecard round={round} onEdit={local ? setEditing : undefined} />
          {local && editing !== null && (
            <Correction
              selected={round.card}
              index={courseIndex(round, editing)}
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
        <>
          <Txt>This round couldn’t be found on this device.</Txt>
          <Button label="View round history" onPress={() => router.replace('/history')} />
        </>
      )}
    </Screen>
  );
}

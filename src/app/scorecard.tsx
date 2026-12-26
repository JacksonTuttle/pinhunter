import { RoundRecap } from '@/features/play/RoundRecap';
import { eligibleRecap } from '@/features/play/recap';
import { useEffect, useState } from 'react';
import { useSync } from '@/features/account/SyncProvider';
import { Correction } from '@/features/play/ScoreEntry';
import { router, useLocalSearchParams } from 'expo-router';
import { RoundActions } from '@/features/play/RoundActions';
import { Scorecard } from '@/features/play/Scorecard';
import {
  courseFor,
  courseIndex,
  roundLabel,
  dateLabel,
  correctScore,
  isDemo,
  isPersonal,
} from '@/features/play/golf';
import { cardSource, findScorecard } from '@/features/play/history';
import { useGame } from '@/services/GameProvider';
import { Button, Screen, Txt } from '@/ui/components';

export default function RoundDetail() {
  const { id, summary } = useLocalSearchParams<{ id: string; summary?: string }>();
  const { data, update, profile } = useGame();
  const [editing, setEditing] = useState<number | null>(null);
  const saved = findScorecard(data.rounds, id);
  const round = saved && (__DEV__ || !isDemo(saved)) ? saved : undefined;
  const showRecap = round && eligibleRecap(round);
  const review = summary === '1';
  const setReview = (open: boolean) => router.setParams({ summary: open ? '1' : '0' });
  const local = round && !isDemo(round);
  const { setCorrecting } = useSync();
  // Allow a finished card to sync while reading the recap. Pause while
  // the score editor holds a draft, just as on the full scorecard.
  useEffect(() => {
    if (!review || editing === null || !local) return;
    setCorrecting(true);
    return () => setCorrecting(false);
  }, [review, editing, local, setCorrecting]);
  const close = () => setEditing(null);
  return (
    <Screen
      title={round ? courseFor(round.card).name : 'Scorecard unavailable'}
      subtitle={round ? (review && showRecap ? 'Round summary' : 'Scorecard') : undefined}
      back
      demo={!!round && !local}
    >
      {round ? (
        <>
          <Txt variant="strong">
            {round.tournament ? 'Tournament · ' : ''}
            {dateLabel(round.date)} · {roundLabel(round)} ·{' '}
            {!local
              ? 'Demo round'
              : isPersonal(round)
                ? (profile?.name ?? 'Your round')
                : cardSource(round)}
          </Txt>
          {review && showRecap ? (
            <RoundRecap edit={setEditing} round={round} card={() => setReview(false)} />
          ) : (
            <>
              {showRecap && (
                <Button label="Round summary" secondary onPress={() => setReview(true)} />
              )}
              <Scorecard round={round} onEdit={local ? setEditing : undefined} />
              {local && <RoundActions key={round.id} round={round} />}
            </>
          )}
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

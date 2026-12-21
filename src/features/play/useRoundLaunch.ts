import { useCallback, useRef } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { useGame } from '@/services/GameProvider';
import { roundMode, type InProgress } from './golf';

// Only an explicit start or resume requests GPS. Restoring a snapshot alone
// must never start a location watch.
export function useRoundLaunch() {
  const {
    data: { active },
    update,
    setGpsRound,
  } = useGame();
  const launching = useRef(false);
  useFocusEffect(
    useCallback(() => {
      launching.current = false;
    }, []),
  );
  const mode = active && roundMode(active, __DEV__);
  function launch(newRound?: InProgress) {
    const round = active ?? newRound;
    if (!round || launching.current) return;
    launching.current = true;
    if (!active) update((current) => (current.active ? current : { ...current, active: round }));
    setGpsRound(roundMode(round, __DEV__) === 'gps' ? round.id : null);
    router.push('/active-round');
  }
  return { launch, mode, resumeLabel: mode === 'gps' ? 'Resume GPS' : 'Resume round' };
}

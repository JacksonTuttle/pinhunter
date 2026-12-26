import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useGame } from '@/services/GameProvider';
import { openRound } from '@/services/progress';
import { roundMode, type InProgress } from './golf';

// A new round must survive a restart before the first score or GPS request.
export function useRoundLaunch() {
  const {
    data: { active },
    commit,
    setGpsRound,
  } = useGame();
  const navigation = useNavigation();
  const launching = useRef(false);
  const [starting, setStarting] = useState(false);
  const [failed, fail] = useState(false);
  useFocusEffect(
    useCallback(() => {
      launching.current = false;
      setStarting(false);
    }, []),
  );
  const mode = active && roundMode(active, __DEV__);
  async function launch(newRound?: InProgress, scoresOnly = false, virtualStart?: () => void) {
    const round = active ?? newRound;
    if (!round || launching.current) return;
    launching.current = true;
    if (!active) {
      setStarting(true);
      fail(false);
      const ok = await commit((current) => openRound(current, round));
      setStarting(false);
      if (!ok) {
        fail(true);
        launching.current = false;
        return;
      }
      // A golfer who left setup while storage was busy can resume later.
      if (!navigation.isFocused()) return;
    }
    if (virtualStart) {
      virtualStart();
      return;
    }
    setGpsRound(!scoresOnly && roundMode(round, __DEV__) === 'gps' ? round.id : null);
    router.push(
      scoresOnly ? { pathname: '/active-round', params: { entry: 'scores' } } : '/active-round',
    );
  }
  return {
    launch,
    mode,
    starting,
    failed,
    resumeLabel: mode === 'gps' ? 'Resume GPS' : 'Resume round',
  };
}

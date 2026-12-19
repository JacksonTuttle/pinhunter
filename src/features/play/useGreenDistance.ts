import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { watchGreenLocation } from '@/services/greenLocation';
import type { MappedHole } from '../terrain/land';
import { greenReading, maxAgeMs, type GreenReading } from './greenDistance';

export type GpsState = GreenReading | { status: 'locating' | 'denied' | 'unavailable' | 'paused' };

export function useGreenDistance(hole: MappedHole, paused: boolean) {
  const focused = useIsFocused();
  const [attempt, retry] = useState(0);
  const [reading, setReading] = useState<GpsState>({ status: 'locating' });
  useEffect(() => {
    if (!focused || paused) return;
    let stop: (() => void) | undefined;
    let expire: ReturnType<typeof setTimeout> | undefined;
    function clear() {
      stop?.();
      stop = undefined;
      clearTimeout(expire);
    }
    function observe() {
      if (AppState.currentState !== 'active') {
        clear();
        setReading({ status: 'paused' });
        return;
      }
      if (stop) return;
      setReading({ status: 'locating' });
      const stale = () => setReading({ status: 'stale' });
      expire = setTimeout(stale, maxAgeMs);
      stop = watchGreenLocation(
        (fix) => {
          clearTimeout(expire);
          const now = Date.now();
          const next = greenReading(hole, fix, now);
          setReading(next);
          if (next.status !== 'stale') expire = setTimeout(stale, maxAgeMs - (now - fix.timestamp));
        },
        (status) => {
          clearTimeout(expire);
          setReading({ status });
        },
      );
    }
    const state = AppState.addEventListener('change', observe);
    observe();
    return () => {
      state.remove();
      clear();
      // A returning screen must wait for a new fix before showing any yardages.
      setReading({ status: 'paused' });
    };
  }, [hole, attempt, focused, paused]);
  return {
    reading: !focused || paused ? ({ status: 'paused' } as const) : reading,
    retry: () => retry((n) => n + 1),
  };
}

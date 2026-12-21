import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { watchGreenLocation } from '@/services/greenLocation';
import { maxAgeMs, type Fix } from './gpsFix';

export type WaitingForGps = { status: 'locating' | 'denied' | 'unavailable' | 'paused' | 'stale' };

export function useForegroundGps<T extends { status: string }>(
  read: (fix: Fix, now: number) => T,
  paused = false,
) {
  const focused = useIsFocused();
  const [attempt, retry] = useState(0);
  const [reading, setReading] = useState<T | WaitingForGps>({ status: 'locating' });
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
          const next = read(fix, now);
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
  }, [read, attempt, focused, paused]);
  return {
    reading: !focused || paused ? ({ status: 'paused' } as const) : reading,
    retry: () => retry((n) => n + 1),
  };
}

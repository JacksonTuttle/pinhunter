import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { locateForCourses } from '@/services/nearby';
import { nearestCourse } from '../courses/catalog';

type State =
  | { status: 'idle' | 'loading' | 'denied' | 'unavailable' }
  | { status: 'ready'; result: NonNullable<ReturnType<typeof nearestCourse>> };

export function useNearestCourse(enabled: boolean) {
  const focused = useIsFocused();
  const [state, setState] = useState<State>({ status: 'idle' });
  const request = useRef<() => void>(() => {});
  useEffect(() => {
    if (!enabled || !focused) return;
    let generation = 0;
    async function refresh(ask: boolean) {
      const id = ++generation;
      if (AppState.currentState !== 'active') {
        setState({ status: 'idle' });
        return;
      }
      setState({ status: 'loading' });
      try {
        const origin = await locateForCourses(ask);
        if (id !== generation) return;
        if (!origin) {
          setState({ status: ask ? 'denied' : 'idle' });
          return;
        }
        const result = nearestCourse(origin);
        setState(result ? { status: 'ready', result } : { status: 'unavailable' });
      } catch {
        if (id === generation) setState({ status: 'unavailable' });
      }
    }
    request.current = () => void refresh(true);
    const listener = AppState.addEventListener('change', () => void refresh(false));
    void refresh(false);
    return () => {
      ++generation;
      listener.remove();
      setState({ status: 'idle' });
    };
  }, [enabled, focused]);
  return { state, refresh: () => request.current() };
}

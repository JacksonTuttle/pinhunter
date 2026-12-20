import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

// The root subscribes before any sheet opens. Share its current preference
// so a freshly mounted modal can choose its native transition on first render.
const listeners = new Set<() => void>();
let reduced = true;
let stop: (() => void) | undefined;

function publish(next: boolean) {
  if (next === reduced) return;
  reduced = next;
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (!stop) {
    let pending = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      pending = false;
      publish(value);
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (pending) publish(value);
      })
      .catch(() => undefined);
    stop = () => {
      pending = false;
      sub.remove();
      reduced = true;
      stop = undefined;
    };
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) stop?.();
  };
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => reduced,
    () => true,
  );
}

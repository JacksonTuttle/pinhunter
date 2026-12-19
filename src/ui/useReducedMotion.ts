import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion() {
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    let active = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduce(value);
      })
      .catch(() => {
        /* Prefer no animation when unavailable. */
      });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

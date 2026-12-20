import { useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

// Never change the scrollable height at the threshold. Only the fixed bar
// changes, so returning from a detail or reversing a scroll keeps its offset.
export function useCompactHeader() {
  const [compact, setCompact] = useState(false);
  const offset = useRef(0);
  const threshold = useRef(44);
  const shown = useRef(false);
  function sync() {
    const next = offset.current >= threshold.current;
    if (shown.current === next) return;
    shown.current = next;
    setCompact(next);
  }
  function measure(height: number) {
    threshold.current = height;
    sync();
  }
  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    offset.current = event.nativeEvent.contentOffset.y;
    sync();
  }
  return { compact, onScroll, measure };
}

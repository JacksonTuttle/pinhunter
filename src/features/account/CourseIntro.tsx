import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useReducedMotion } from '@/ui/useReducedMotion';
import { Surface } from '../terrain/Surface';
import { cameraFrame, flight } from '../terrain/camera';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import type { MappedHole } from '../terrain/land';

// The aerial stays visible until the actual course is ready. The flight is
// local, finite and independent of the player's location and shot controls.
export function CourseIntro({ hole, paused }: { hole: MappedHole; paused: boolean }) {
  const focused = useIsFocused();
  const reduce = useReducedMotion();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [failed, fail] = useState(false);
  const [size, resize] = useState({ width: 0, height: 0 });
  const unavailable = useCallback(() => fail(true), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => setActive(next === 'active'));
    return () => sub.remove();
  }, []);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => resize(e.nativeEvent.layout)}
    >
      <CoursePortrait hole={hole} />
      {focused && active && !reduce && !failed && size.width > 0 && size.height > 0 && (
        <Approach hole={hole} {...size} paused={paused} unavailable={unavailable} />
      )}
    </View>
  );
}

function Approach({
  hole,
  width,
  height,
  paused,
  unavailable,
}: {
  hole: MappedHole;
  width: number;
  height: number;
  paused: boolean;
  unavailable: () => void;
}) {
  const [ready, show] = useState(false);
  const [position, advance] = useState(0);
  const loaded = useCallback(() => show(true), []);
  const finished = position >= 1;
  useEffect(() => {
    if (!ready || paused || finished) return;
    let frame = 0,
      last = 0;
    function tick(now: number) {
      if (!last) last = now;
      if (now - last >= 40) {
        const dt = Math.min(100, now - last);
        last = now;
        advance((t) => Math.min(1, t + dt / 4800));
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, paused, finished]);
  const frame = useMemo(() => {
    const t = 0.5 - 0.5 * Math.cos(Math.PI * position);
    return cameraFrame(flight(hole, 0.22 + 0.6 * t), width, height);
  }, [hole, width, height, position]);
  return (
    <View style={[StyleSheet.absoluteFill, { opacity: ready ? 1 : 0 }]}>
      <Surface frame={frame} hole={hole} onReady={loaded} onFail={unavailable} />
    </View>
  );
}

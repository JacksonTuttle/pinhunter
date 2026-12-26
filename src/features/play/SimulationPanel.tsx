import { View } from 'react-native';
import { Metric, Options, Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { Sheet } from '@/ui/Sheet';
import type { Ground, MappedHole } from '../terrain/land';
import { distance, type Point } from './geometry';
import {
  misses,
  type Miss,
  type Signal,
  signals,
  simulatedReading,
  virtualLanding,
} from './simulation';

export function SimulationPanel({
  hole,
  origin,
  signal,
  setSignal,
  close,
}: {
  hole: MappedHole;
  origin: Ground;
  signal: Signal;
  setSignal: (signal: Signal) => void;
  close: () => void;
}) {
  const result = simulatedReading(hole, origin, signal);
  return (
    <Sheet title="Virtual GPS" close={close}>
      <Txt color={c.lightGold}>Simulated position · Practice only</Txt>
      <Options options={signals} selected={signal} onSelect={setSignal} />
      {result.status === 'ready' ? (
        <View style={styles.row}>
          <Metric label="Front · yd" value={result.front} />
          <Metric label="Center · yd" value={result.center} accent />
          <Metric label="Back · yd" value={result.back} />
        </View>
      ) : (
        <Txt accessibilityLiveRegion="polite">
          {signal === 'Ready'
            ? 'Outside the mapped hole or green edges unavailable.'
            : 'Signal interrupted. You can keep score. Choose Ready to resume tracking.'}
        </Txt>
      )}
      <Txt variant="caption" color={c.secondary}>
        These distances use the map at your last simulated landing. The shot planner uses the
        selected scorecard.
      </Txt>
    </Sheet>
  );
}

export function MissOptions({
  selected,
  choose,
  target,
  yards,
  ball,
}: {
  selected: Miss;
  choose: (miss: Miss) => void;
  target: Point;
  yards: number;
  ball: Point;
}) {
  const point = virtualLanding(target, selected, yards);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ ...styles.row, flexWrap: 'wrap', justifyContent: 'center' }}>
        {misses.map((m) => (
          <Tap
            key={m}
            accessibilityRole="radio"
            accessibilityState={{ checked: m === selected }}
            onPress={() => choose(m)}
            style={{
              justifyContent: 'center',
              paddingHorizontal: 10,
              borderRadius: 12,
              backgroundColor: m === selected ? c.gold : c.elevated,
            }}
          >
            <Txt variant="caption" color={m === selected ? c.navy : c.pearl}>
              {m}
            </Txt>
          </Tap>
        ))}
      </View>
      <Txt color={c.lightGold} accessibilityLiveRegion="polite">
        Simulated · {Math.round(distance(ball, point))} yd shot ·{' '}
        {Math.round(distance(point, { x: 0, y: yards }))} yd left
      </Txt>
    </View>
  );
}

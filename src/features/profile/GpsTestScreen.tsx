import { useState } from 'react';
import { useIsFocused } from 'expo-router';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Button, feedback, Screen, styles, Tap, Txt } from '@/ui/components';
import { Flag, LocateFixed } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { accuracyYards, positionReading, type ReadyFix } from '../play/gpsFix';
import { useForegroundGps } from '../play/useForegroundGps';
import { finishTestShot, testDistance } from './gpsTest';

const messages = {
  locating: 'Finding your position…',
  paused: 'GPS paused',
  stale: 'Waiting for a fresh GPS reading…',
  weak: 'Low accuracy. Check Precise Location and try a clear view of the sky.',
  unavailable: 'Location unavailable. Check Location Services.',
  denied: 'Allow location while using PinTheory in Settings, then retry.',
};

export function GpsTestScreen() {
  const focused = useIsFocused();
  return focused ? <GpsTest /> : null;
}

function GpsTest() {
  const [running, setRunning] = useState(false);
  return (
    <Screen back title="GPS Test" compactTitle="GPS Test" demo={false}>
      {running ? (
        <Measurement stop={() => setRunning(false)} />
      ) : (
        <>
          <Txt>Measure a shot anywhere using your phone’s location. No round required.</Txt>
          <View style={styles.line} />
          <View style={styles.group}>
            <Txt variant="heading">Try a walk</Txt>
            <Txt>
              Mark your start, walk to a landmark and finish the shot. You’ll see the straight-line
              distance and direction.
            </Txt>
            <Txt color={c.secondary}>
              To test yardage to a pin, set the pin at the landmark first. Walk away and mark your
              start for the return.
            </Txt>
          </View>
          <Button icon={LocateFixed} label="Start GPS" onPress={() => setRunning(true)} />
          <Txt variant="caption" color={c.secondary}>
            GPS pauses in the background. Stopping or leaving clears your marks. Nothing goes into
            your rounds or stats.
          </Txt>
        </>
      )}
    </Screen>
  );
}

type Distance = ReturnType<typeof testDistance>;

function DistanceReading({
  title,
  value,
  small = false,
}: {
  title: string;
  value: Distance | null;
  small?: boolean;
}) {
  const yards = value?.yards;
  const description = !value
    ? 'Waiting for GPS'
    : value.yards === null
      ? 'Within GPS accuracy, plus or minus ' + value.errorYards + ' yards'
      : value.yards + ' yards, plus or minus ' + value.errorYards + ' yards, ' + value.direction;
  return (
    <View style={styles.between} accessible accessibilityLabel={title + ', ' + description}>
      <View style={{ flex: 1, gap: space.xs }}>
        <Txt variant="strong" color={c.secondary}>
          {title}
        </Txt>
        <Txt
          variant="number"
          color={small ? c.pearl : c.lightGold}
          style={!small && { fontSize: 54 }}
        >
          {yards ?? '—'}
          <Txt variant="heading" color={c.secondary}>
            {' '}
            yd
          </Txt>
        </Txt>
        {value && (
          <Txt variant="caption" color={c.secondary}>
            {value.yards === null ? 'Within GPS accuracy' : value.direction} · ±{value.errorYards}{' '}
            yd
          </Txt>
        )}
      </View>
      {value && value.bearing !== null && (
        <View aria-hidden style={{ alignItems: 'center' }}>
          <Txt variant="caption" color={c.secondary}>
            N
          </Txt>
          <Svg width={small ? 56 : 84} height={small ? 56 : 84} viewBox="0 0 80 80">
            <Circle cx={40} cy={40} r={38} stroke={c.stroke} strokeWidth={2} fill="none" />
            <Path d="M40 2v7M2 40h7M78 40h-7M40 78v-7" stroke={c.secondary} strokeWidth={2} />
            <Path
              d="M40 14L53 57L40 49L27 57Z"
              transform={'rotate(' + value.bearing + ' 40 40)'}
              fill={small ? c.pearl : c.lightGold}
            />
          </Svg>
        </View>
      )}
    </View>
  );
}

function Measurement({ stop }: { stop: () => void }) {
  const { reading, retry } = useForegroundGps(positionReading);
  const [pin, setPin] = useState<ReadyFix | null>(null);
  const [start, setStart] = useState<ReadyFix | null>(null);
  const [last, setLast] = useState<ReturnType<typeof finishTestShot>>(null);
  const fix = reading.status === 'ready' ? reading.fix : null;
  const shot = start && fix && fix.timestamp >= start.timestamp ? testDistance(start, fix) : null;
  const remaining = pin && fix && fix.timestamp >= pin.timestamp ? testDistance(fix, pin) : null;
  const canFinish = !!(start && fix && fix.timestamp > start.timestamp && shot?.yards != null);
  const retryable =
    reading.status === 'denied' || reading.status === 'unavailable' || reading.status === 'stale';

  function markShot() {
    if (!fix || positionReading(fix, Date.now()).status !== 'ready') return retry();
    if (start) {
      const completed = finishTestShot(start, fix, Date.now());
      if (!completed) return;
      setLast(completed);
      setStart(null);
      feedback('success');
    } else {
      setStart(fix);
      setLast(null);
      feedback();
    }
  }
  function markPin() {
    if (pin) setPin(null);
    else if (fix && positionReading(fix, Date.now()).status === 'ready') setPin(fix);
    else return retry();
    feedback();
  }

  return (
    <>
      <View style={styles.between}>
        <View style={[styles.row, { flex: 1 }]}>
          <LocateFixed size={18} color={fix ? c.mint : c.lightGold} />
          <Txt
            style={{ flex: 1 }}
            color={fix ? c.mint : c.lightGold}
            accessibilityLiveRegion="polite"
          >
            {reading.status === 'ready'
              ? 'GPS ±' + accuracyYards(reading.fix.accuracy) + ' yd'
              : messages[reading.status]}
          </Txt>
        </View>
        <Tap onPress={stop} style={{ justifyContent: 'center' }}>
          <Txt variant="strong" color={c.gold}>
            Stop GPS
          </Txt>
        </Tap>
      </View>
      <View style={styles.line} />
      {(start || last) && (
        <DistanceReading title={start ? 'From start' : 'Last shot'} value={start ? shot : last} />
      )}
      {pin && <DistanceReading title="To pin" value={remaining} small={!!(start || last)} />}
      {fix && !start && !pin && !last && (
        <View style={styles.group}>
          <Txt variant="heading">Ready to measure</Txt>
          <Txt>Mark your start here, or set a pin to measure the distance back to this spot.</Txt>
        </View>
      )}
      {start && fix && !canFinish && <Txt>Walk a little farther to get a clear measurement.</Txt>}
      {retryable ? (
        <Button label="Retry GPS" onPress={retry} />
      ) : (
        <Button
          label={start ? 'Finish shot' : 'Mark start'}
          disabled={!fix || (!!start && !canFinish)}
          onPress={markShot}
        />
      )}
      <Button
        label={pin ? 'Clear pin' : 'Set pin here'}
        icon={Flag}
        secondary
        disabled={!pin && !fix}
        onPress={markPin}
      />
      <Txt variant="caption" color={c.secondary}>
        Straight-line estimates. North is always up. The arrows show direction between points.
      </Txt>
    </>
  );
}

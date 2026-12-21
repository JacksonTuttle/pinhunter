import { flightPath, type Traces } from './flightPath';
import { Tracer } from './Tracer';
import { CourseGolfer } from '@/features/terrain/Golfer';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Tap, Txt, feedback, styles } from '@/ui/components';
import { Crosshair, Globe } from '@/ui/icons';
import { OverheadPhoto } from '@/features/terrain/OverheadPhoto';
import { aimingMap } from '@/features/terrain/overhead';
import { isMapTap } from '@/features/terrain/controls';
import { imageryCredit, type MappedHole } from '@/features/terrain/land';
import { colors as c } from '@/ui/theme';
import {
  adjustmentDirection,
  distance,
  inLandingZone,
  localTap,
  prefersFlag,
  shotDistances,
  stepAim,
  type Point,
  type RoundViewport,
} from './geometry';

export interface CourseViewProps {
  viewport: RoundViewport;
  club: string;
  traces: Traces;
  yards: number;
  beyond: number;
  ball: Point;
  target: Point;
  pin: Point;
  carry: number | null;
  hole: MappedHole;
  top: number;
  onTarget: (point: Point) => void;
  tapMap: (point: Point) => void;
  selectGreen?: () => void;
  onExplore: () => void;
  onReset: () => void;
  inspectPin: () => void;
  inspectTarget: () => void;
}
export function CourseView(props: CourseViewProps) {
  const [width, setWidth] = useState(0);
  return (
    <View
      style={{ flex: 1, overflow: 'hidden', backgroundColor: c.navy }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 && <HoleMap {...props} width={width} />}
    </View>
  );
}

function HoleMap({
  club,
  traces,
  width,
  viewport,
  top,
  hole,
  ball,
  target,
  pin,
  yards,
  beyond,
  carry,
  onTarget,
  tapMap,
  selectGreen,
  onExplore,
  onReset,
  inspectPin,
  inspectTarget,
}: CourseViewProps & { width: number }) {
  const { fitHeight } = viewport;
  const transform = useMemo(
    () => aimingMap(hole, width, fitHeight, top, yards, beyond),
    [width, fitHeight, top, yards, beyond, hole],
  );
  const start = transform.project(ball);
  const aim = transform.project(target);
  const end = transform.project(pin);
  const handleLeft = Math.max(0, Math.min(width - 64, aim.x - 32));
  const handleTop = aim.y - 32;
  const drag = useRef<{ start: Point; time: number; origin: Point; moving: boolean } | null>(null);
  const { shot, left, direct } = shotDistances(ball, target, pin);

  const rx = carry === null ? null : Math.max(26, Math.min(66, carry * 0.088 * transform.across));
  const trace = (dir?: Traces['miss']) => flightPath(start, aim, (p) => p, dir);
  const miss = traces.enabled && traces.miss ? trace(traces.miss) : null;
  const putLeft = aim.x > width - 103 || (aim.x > 105 && (miss?.end?.x ?? 0) > aim.x + 8);
  const labelX = putLeft ? aim.x - 103 : aim.x + 28;
  const nearPin = distance(aim, end) < 85;
  const tapFlag = selectGreen ?? inspectPin;
  const tapRing = selectGreen && distance(target, pin) === 0 ? selectGreen : inspectTarget;
  return (
    <>
      <OverheadPhoto frame={transform.frame} land={hole.land} />
      <LinearGradient
        pointerEvents="none"
        colors={['#04101DFB', '#04101D7D', '#04101D12', '#04101D05', '#04101D44']}
        locations={[0, 0.115, 0.31, 0.74, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={width} height={viewport.canvasHeight} aria-hidden>
          <Defs>
            <RadialGradient id="ball" cx="30%" cy="20%" r="80%">
              <Stop offset="0" stopColor="white" />
              <Stop offset="0.6" stopColor="#F3F4F1" />
              <Stop offset="1" stopColor="#849294" />
            </RadialGradient>
          </Defs>
          {traces.enabled ? (
            <>
              <Tracer line={trace()} />
            </>
          ) : (
            <Path
              d={`M${start.x} ${start.y}L${aim.x} ${aim.y}`}
              stroke="white"
              strokeWidth={2}
              fill="none"
            />
          )}
          <Path
            d={'M' + aim.x + ' ' + aim.y + ' L' + end.x + ' ' + end.y}
            stroke="white"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeDasharray="1 6"
          />
          <Path d={'M' + end.x + ' ' + end.y + ' v-29'} stroke="white" strokeWidth={1.6} />
          <Path d={'M' + end.x + ' ' + (end.y - 29) + ' l17 6 -17 6 Z'} fill="#FFC849" />
          {rx !== null && (
            <Ellipse
              cx={aim.x}
              cy={aim.y}
              rx={rx}
              ry={rx * 0.55}
              fill="#1AB9AA"
              fillOpacity={0.27}
              stroke="#74E0BC"
              strokeOpacity={0.86}
            />
          )}
          <Ellipse
            cx={aim.x}
            cy={aim.y}
            rx={11}
            ry={4.8}
            fill="#08131D66"
            stroke="white"
            strokeWidth={3}
          />
          {miss && <Tracer line={miss} miss />}
          <Ellipse cx={start.x + 4} cy={start.y + 5} rx={8} ry={3} fill="#07151099" />
          <Circle cx={start.x} cy={start.y} r={5.5} fill="url(#ball)" />
        </Svg>
        <CourseGolfer
          ball={start}
          flat
          height={fitHeight}
          width={width}
          pin={end}
          target={aim}
          club={club}
        />
      </View>
      <Pressable
        accessible={false}
        style={StyleSheet.absoluteFill}
        onPress={({ nativeEvent: e }) => {
          const tap = localTap(e);
          if (!tap) return;
          if (rx && inLandingZone(tap, aim, rx, rx * 0.55)) tapRing();
          else tapMap(transform.unproject(tap));
        }}
      />
      <Tap
        accessibilityLabel={
          selectGreen
            ? hole.mappedCenter
              ? 'Aim at my flag'
              : 'Aim at green center'
            : 'Check pin distance'
        }
        accessibilityValue={{
          text:
            'Map estimate, ' + direct + (hole.mappedCenter ? ' yards to flag' : ' yards to center'),
        }}
        onPress={tapFlag}
        style={{ position: 'absolute', left: end.x - 20, top: end.y - 39, width: 54, height: 52 }}
      />
      <Tap
        accessibilityLabel="Check shot distance"
        accessibilityValue={{ text: shot + ' yards to target' }}
        onPress={inspectTarget}
        style={[
          s.reading,
          {
            left: Math.max(4, Math.min(width - 78, labelX)),
            top: Math.max(top + 52, aim.y - 24),
          },
        ]}
      >
        <View style={s.distance}>
          <Txt
            variant="strong"
            maxFontSizeMultiplier={1.15}
            style={{ fontSize: 14, textAlign: 'center' }}
          >
            ≈{shot} yd
          </Txt>
        </View>
      </Tap>
      {left > 0 && (
        <Tap
          accessibilityLabel="Check remaining distance"
          accessibilityValue={{ text: left + ' yards left to pin' }}
          onPress={inspectTarget}
          style={[
            s.reading,
            {
              width: 94,
              left: nearPin
                ? Math.max(3, Math.min(width - 98, end.x + (labelX < end.x ? 18 : -111)))
                : Math.max(3, Math.min(width - 98, (aim.x + end.x) / 2 - 47)),
              top: nearPin ? end.y : (aim.y + end.y) / 2 - 22,
            },
          ]}
        >
          <View style={s.distance}>
            <Txt
              variant="caption"
              maxFontSizeMultiplier={1.1}
              style={{ fontSize: 12, textAlign: 'center' }}
            >
              ≈{left} yd left
            </Txt>
          </View>
        </Tap>
      )}
      <View
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={({ nativeEvent: e }) => {
          drag.current = {
            start: { x: e.pageX, y: e.pageY },
            time: e.timestamp,
            origin: aim,
            moving: false,
          };
        }}
        onResponderStart={({ nativeEvent: e }) => {
          if (e.touches.length > 1) drag.current = null;
        }}
        onResponderTerminate={() => {
          drag.current = null;
        }}
        onResponderMove={({ nativeEvent: e }) => {
          const active = drag.current;
          if (!active) return;
          const point = {
            x: active.origin.x + e.pageX - active.start.x,
            y: active.origin.y + e.pageY - active.start.y,
          };
          if (!active.moving && distance(active.origin, point) < 5) return;
          active.moving = true;
          onTarget(transform.unproject(point));
        }}
        onResponderRelease={(e) => {
          const active = drag.current;
          drag.current = null;
          if (!active) return;
          if (active.moving) return feedback();
          if (!isMapTap(active.start, e.nativeEvent, e.nativeEvent.timestamp - active.time)) return;
          // A synthesized click after touch release can hit the newly opened backdrop.
          e.preventDefault();
          const tap = {
            x: handleLeft + e.nativeEvent.locationX,
            y: handleTop + e.nativeEvent.locationY,
          };
          if (prefersFlag(tap, end, aim)) tapFlag();
          else tapRing();
        }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Aiming target"
        accessibilityHint="Tap for landing distances, drag across the course or adjust in five yard steps."
        accessibilityValue={{ text: 'Simulated ' + shot + ' yards, ' + left + ' yards left' }}
        accessibilityActions={[
          { name: 'activate', label: 'Check landing distances' },
          { name: 'increment' },
          { name: 'decrement' },
          { name: 'left', label: 'Aim left' },
          { name: 'right', label: 'Aim right' },
        ]}
        onAccessibilityAction={(e) => {
          const action = e.nativeEvent.actionName;
          if (action === 'activate') return inspectTarget();
          const direction = adjustmentDirection(action);
          if (direction) onTarget(stepAim(target, yards + beyond, direction));
        }}
        style={{
          position: 'absolute',
          left: handleLeft,
          top: handleTop,
          width: 64,
          height: 64,
          touchAction: 'none',
        }}
      />
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', bottom: 3, left: 12, right: 12, gap: 5 }}
      >
        <View pointerEvents="box-none" style={[styles.row, { justifyContent: 'flex-end', gap: 9 }]}>
          <Tap
            accessibilityLabel="Switch to 3D"
            style={[s.control, styles.row, { gap: 5, paddingHorizontal: 11 }]}
            onPress={onExplore}
          >
            <Globe size={17} color={c.lightGold} />
            <Txt variant="caption" color={c.lightGold}>
              3D
            </Txt>
          </Tap>
          <Tap accessibilityLabel="Reset aim" onPress={onReset} style={s.control}>
            <Crosshair color={c.pearl} size={21} />
          </Tap>
        </View>
        <View
          pointerEvents="none"
          style={{
            alignSelf: 'flex-start',
            backgroundColor: c.overlay,
            padding: 5,
            borderRadius: 8,
          }}
        >
          <Txt variant="caption" maxFontSizeMultiplier={1.1} style={{ fontSize: 10 }}>
            {imageryCredit(hole.land)} · © OpenStreetMap contributors
          </Txt>
        </View>
      </View>
    </>
  );
}
const s = StyleSheet.create({
  reading: {
    position: 'absolute',
    width: 74,
    justifyContent: 'center',
  },
  distance: {
    paddingHorizontal: 5,
    minHeight: 27,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5,17,19,0.78)',
    borderColor: '#FFFFFF88',
    borderWidth: 1,
    paddingVertical: 4,
  },
  control: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: '#08131DAD',
    borderWidth: 1,
    borderColor: '#FFFFFF77',
  },
});

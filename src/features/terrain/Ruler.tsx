import { ClubInsight } from '../play/ClubInsight';
import { Sheet } from '@/ui/Sheet';
import { HazardDistances } from '../play/HazardDistances';
import { hazards } from '../play/hazards';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { PlaysLikeRow, usePlayingDistance } from '../play/PlayingConditions';
import { carryDifference, closestCarry } from '../play/bag';
import { adjustmentDirection, rulerTap, type Point } from '../play/geometry';
import { useGame } from '@/services/GameProvider';
import { Tap, Txt, feedback, styles } from '@/ui/components';
import { Ruler, ChevronDown, ChevronUp, X } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { isMapTap, stepGround } from './controls';
import type { Frame } from './camera';
import type { useCameraGestures } from './useCameraGestures';
import { type Ground, type MappedHole } from './land';
import { layupPoint, leaveOptions, mapYards, measureShot, onMap } from './measure';

export function MeasureButton({ open, compact = false }: { open: () => void; compact?: boolean }) {
  return (
    <Tap
      accessibilityLabel="Measure distances"
      onPress={open}
      style={[s.button, !compact && { paddingHorizontal: 13 }]}
    >
      <Ruler color={c.lightGold} size={19} />
      {!compact && (
        <Txt variant="caption" maxFontSizeMultiplier={1.15}>
          Measure
        </Txt>
      )}
    </Tap>
  );
}

interface Plan {
  hole: MappedHole;
  from: Ground;
  mark: Ground;
  move: (point: Ground) => void;
}

export function RulerOverlay({
  hole,
  from,
  mark,
  move,
  frame,
  width,
  height,
  pick,
  pinShape,
  scoutGestures,
  inspectPin,
  onDrag,
}: Plan & {
  pinShape: 'center' | 'flag';
  // Scout shares Play's landing zone in RouteOverlay. Keep this hit area
  // for target adjustment and pass multi-touch back to the same camera.
  scoutGestures?: ReturnType<typeof useCameraGestures>;
  inspectPin: () => void;
  onDrag?: (active: boolean) => void;
  frame: Pick<Frame, 'project'>;
  width: number;
  height: number;
  pick: (x: number, y: number) => Ground | null;
}) {
  const origin = frame.project(from),
    target = frame.project(mark),
    end = frame.project(hole.pin);
  const gesture = useRef<{
    start: Point;
    started: number;
    origin: Point;
    tap: Ground | 'inspect' | null;
    dragging: boolean;
  } | null>(null);
  const visible = (p: typeof origin) =>
    p.visible && Math.abs(p.x) < width * 6 && Math.abs(p.y) < height * 6;
  if (!visible(target)) return null;
  const { x, y } = target;
  const line = (p: typeof origin) => `M${x} ${y}L${p.x} ${p.y}`;
  const to = Math.round(mapYards(from, mark, hole)),
    left = Math.round(mapYards(mark, hole.pin, hole));
  return (
    <>
      {!scoutGestures && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={width} height={height} aria-hidden>
            {visible(origin) && (
              <>
                <Path d={line(origin)} stroke="#05131DA0" strokeWidth={4.5} />
                <Path d={line(origin)} stroke={c.lightGold} strokeWidth={2.4} />
              </>
            )}
            {visible(end) && (
              <>
                <Path d={line(end)} stroke="#05131D9A" strokeWidth={3.6} />
                <Path d={line(end)} stroke="white" strokeWidth={2} strokeDasharray="4 5" />
              </>
            )}
            <Circle cx={x} cy={y} r={13} fill="#07131DA6" stroke={c.navy} strokeWidth={5} />
            <Circle cx={x} cy={y} r={13} fill="none" stroke={c.lightGold} strokeWidth={2.6} />
            <Path
              d={`M${x - 18} ${y}h10m16 0h10M${x} ${y - 18}v10m0 16v10`}
              stroke={c.lightGold}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <Circle cx={x} cy={y} r={3} fill="white" />
          </Svg>
        </View>
      )}
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Distance target"
        aria-valuetext={`About ${to} yards to target, then ${left} yards to ${hole.mappedCenter ? 'flag' : 'center'}`}
        accessibilityHint="Drag or adjust in five yard steps."
        accessibilityActions={[
          { name: 'increment' },
          { name: 'decrement' },
          { name: 'left', label: 'Move left' },
          { name: 'right', label: 'Move right' },
        ]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          const direction = adjustmentDirection(actionName);
          if (direction) move(stepGround(hole.land, mark, hole.bearing, direction));
        }}
        style={{
          position: 'absolute',
          left: x - 32,
          top: y - 32,
          width: 64,
          height: 64,
          touchAction: 'none',
        }}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={({ nativeEvent: e }) => {
          onDrag?.(true);
          const tap = { x: x + e.locationX - 32, y: y + e.locationY - 32 };
          const action = rulerTap(tap, target, visible(end) ? end : null, pinShape);
          gesture.current = {
            start: { x: e.pageX, y: e.pageY },
            started: e.timestamp,
            origin: target,
            tap: action === 'place' ? pick(tap.x, tap.y) : action === 'inspect' ? 'inspect' : null,
            dragging: false,
          };
        }}
        onResponderStart={(event) => {
          if (event.nativeEvent.touches.length < 2) return;
          if (gesture.current) {
            gesture.current = null;
            scoutGestures?.onResponderGrant(event);
          } else scoutGestures?.onResponderStart(event);
        }}
        onResponderEnd={(event) => {
          if (!gesture.current) scoutGestures?.onResponderEnd(event);
        }}
        onResponderMove={(event) => {
          const active = gesture.current;
          if (!active) return scoutGestures?.onResponderMove(event);
          const e = event.nativeEvent;
          const dx = e.pageX - active.start.x,
            dy = e.pageY - active.start.y;
          if (!active.dragging && Math.hypot(dx, dy) < 5) return;
          active.dragging = true;
          const point = pick(active.origin.x + dx, active.origin.y + dy);
          if (point && onMap(hole, point)) move(point);
        }}
        onResponderTerminate={() => {
          if (!gesture.current) scoutGestures?.onResponderTerminate();
          gesture.current = null;
          onDrag?.(false);
        }}
        onResponderRelease={(e) => {
          const active = gesture.current;
          gesture.current = null;
          onDrag?.(false);
          if (!active) return scoutGestures?.onResponderTerminate();
          if (active.dragging) return feedback();
          if (!isMapTap(active.start, e.nativeEvent, e.nativeEvent.timestamp - active.started))
            return;
          if (active.tap === 'inspect') {
            e.preventDefault();
            inspectPin();
          } else if (active.tap && onMap(hole, active.tap)) {
            move(active.tap);
            feedback();
          }
        }}
      />
    </>
  );
}

export function MeasureBar({
  hole,
  from,
  mark,
  move,
  close,
  placeGolfer,
}: Plan & { close: () => void; placeGolfer?: () => void }) {
  const { data, anonymous } = useGame();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 365 || fontScale > 1.15;
  const [details, setDetails] = useState(false);
  const [crossings, showCrossings] = useState(false);
  const obstacles = useMemo(() => hazards(hole, from, mark), [hole, from, mark]);
  const obstacle = obstacles.find((item) => item.atTarget) ?? obstacles[0];
  const warning = obstacle?.atTarget
    ? obstacle.kind === 'Water'
      ? 'Target in water'
      : 'Target in sand'
    : undefined;
  const bag = data.active?.tournament ? [] : (data.bag ?? []);
  const { toTarget, remaining, closest: straight } = measureShot(hole, from, mark, bag);
  const estimate = usePlayingDistance(hole.land, from, mark, toTarget);
  const closest = estimate ? closestCarry(bag, estimate.adjusted) : straight;
  if (data.active?.tournament)
    return (
      <View style={[s.bar, styles.between, { paddingHorizontal: 12 }]}>
        <View style={{ flex: 1 }}>
          <Txt variant="caption">Target · yd</Txt>
          <Txt variant="number">{toTarget}</Txt>
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="caption">Left to {hole.mappedCenter ? 'flag' : 'center'}</Txt>
          <Txt color={c.lightGold} variant="number">
            {remaining}
          </Txt>
        </View>
        <Tap style={s.close} accessibilityLabel="Stop measuring" onPress={close}>
          <X size={19} color={c.pearl} />
        </Tap>
      </View>
    );
  const difference = closest ? carryDifference(closest.yards, estimate?.adjusted ?? toTarget) : '';
  const noMatch = toTarget ? 'No carries' : 'At target';
  const Chevron = details ? ChevronDown : ChevronUp;
  const choices = !details
    ? []
    : leaveOptions.map((leave) => ({ leave, point: layupPoint(hole, from, leave) }));
  return (
    <View style={s.bar}>
      <View style={[styles.row, { gap: 0 }]}>
        <Tap
          style={s.values}
          accessibilityLabel={anonymous ? 'Layup distances' : 'Layups and club carry'}
          accessibilityState={{ expanded: details }}
          accessibilityValue={{
            text:
              `About ${toTarget} yards to target, ${remaining} left to ${hole.mappedCenter ? 'flag' : 'center'}. ` +
              (anonymous
                ? ''
                : closest
                  ? `Nearest saved carry, ${closest.name}, ${difference}`
                  : noMatch),
          }}
          onPress={() => setDetails(!details)}
        >
          {[
            [toTarget, compact ? 'Target · yd' : 'Target'],
            [remaining, hole.mappedCenter ? 'To flag' : compact ? 'Left · yd' : 'Left'],
          ].map(([yards, label], i) => (
            <View key={label} style={{ flex: 1, gap: 1 }}>
              <Txt
                variant="number"
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.15}
                style={{ fontSize: compact ? 20 : 18 }}
                color={i ? c.pearl : c.lightGold}
              >
                ≈{yards}
                {!compact && ' yd'}
              </Txt>
              <Txt
                variant="caption"
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.15}
                style={{ fontSize: 11 }}
                color={c.secondary}
              >
                {label}
              </Txt>
            </View>
          ))}
          {!anonymous && (
            <View style={{ flex: compact ? 1.45 : 1.23, gap: 3 }}>
              <Txt
                variant="strong"
                maxFontSizeMultiplier={1.2}
                numberOfLines={2}
                adjustsFontSizeToFit
              >
                {closest?.name ?? '—'}
              </Txt>
              <Txt
                variant="caption"
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.15}
                style={{ fontSize: 11 }}
                color={c.secondary}
              >
                {!closest ? noMatch : difference}
              </Txt>
            </View>
          )}
          <Chevron size={17} color={c.lightGold} />
        </Tap>
        <Tap style={s.close} accessibilityLabel="Stop measuring" onPress={close}>
          <X size={20} color={c.pearl} />
        </Tap>
      </View>
      <View style={[styles.row, { paddingHorizontal: 12 }]}>
        <View style={{ flex: 1 }}>
          <PlaysLikeRow estimate={estimate} />
        </View>
        <Tap
          accessibilityLabel="Hazards"
          accessibilityValue={{
            text: obstacle
              ? (warning ?? obstacle.kind) +
                ', ' +
                (obstacle.clear === null
                  ? 'far edge unknown'
                  : 'far edge about ' + obstacle.clear + ' yards')
              : 'Check mapped crossings',
          }}
          style={{ justifyContent: 'center', alignItems: 'flex-end', maxWidth: '38%' }}
          onPress={() => showCrossings(true)}
        >
          <Txt variant="strong" color={c.lightGold}>
            {warning ?? 'Hazards'}
          </Txt>
          {obstacle?.clear != null && (
            <Txt color={c.secondary} variant="caption" style={{ textAlign: 'right' }}>
              Carry ≈{obstacle.clear} yd
            </Txt>
          )}
        </Tap>
      </View>
      {crossings && (
        <Sheet title="Hazard distances" close={() => showCrossings(false)}>
          <Txt>To target · ≈{toTarget} yd</Txt>
          <HazardDistances hole={hole} from={from} to={mark} />
          {!anonymous && <ClubInsight yards={estimate?.adjusted ?? toTarget} />}
        </Sheet>
      )}
      {details && (
        <View style={{ paddingHorizontal: 12, paddingBottom: 8, gap: 6 }}>
          {choices.some(({ point }) => point) && (
            <View style={[styles.row, { gap: 5 }]}>
              <Txt variant="caption" maxFontSizeMultiplier={1.18} style={{ flex: 1 }}>
                Leave{!compact && ' (yd)'}
              </Txt>
              {choices.map(({ leave, point }) => {
                const selected = !!point && Math.round(mapYards(point, mark, hole)) === 0;
                return (
                  <Tap
                    key={leave}
                    haptic={!selected}
                    accessibilityLabel={`Leave ${leave} yards to ${hole.mappedCenter ? 'flag' : 'center'}`}
                    accessibilityState={{ selected, disabled: !point }}
                    disabled={!point}
                    style={[s.option, selected && { backgroundColor: c.lightGold }]}
                    onPress={() => {
                      if (point) {
                        move(point);
                        setDetails(false);
                      }
                    }}
                  >
                    <Txt
                      variant="strong"
                      maxFontSizeMultiplier={1.15}
                      color={selected ? c.navy : c.pearl}
                    >
                      {leave}
                    </Txt>
                  </Tap>
                );
              })}
            </View>
          )}
          {!anonymous && (
            <Txt variant="caption" color={c.secondary} maxFontSizeMultiplier={1.2}>
              {closest
                ? `Nearest carry · ${closest.name} · ${closest.yards} yd · ${difference}`
                : !toTarget
                  ? 'Move the target to compare clubs.'
                  : 'Add carry distances in Edit bag to compare clubs.'}
            </Txt>
          )}
          {placeGolfer && (
            <Tap style={{ justifyContent: 'center' }} onPress={placeGolfer}>
              <Txt variant="strong" color={c.lightGold}>
                Move golfer here
              </Txt>
            </Tap>
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#FAFFFC70',
    backgroundColor: '#061621E6',
  },
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.stroke,
    backgroundColor: c.slate,
    paddingHorizontal: 4,
  },
  values: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingLeft: 11,
    gap: 8,
  },
  close: { alignItems: 'center', justifyContent: 'center' },
  option: {
    borderRadius: 9,
    backgroundColor: c.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 0.68,
  },
});

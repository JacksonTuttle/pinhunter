import type { Traces } from '../play/flightPath';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { Button, Tap, Txt, styles, feedback } from '@/ui/components';
import {
  Globe,
  Map as MapIcon,
  Flag,
  UserRound,
  Info,
  Minus,
  Move,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Lock,
  LockOpen,
} from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c, space } from '@/ui/theme';
import { useReducedMotion } from '@/ui/useReducedMotion';
import { inLandingZone, localTap, prefersFlag, type Point } from '../play/geometry';
import { type MappedHole, earthUrl, toGround, toDemo, type Ground } from './land';
import {
  bounded,
  cameraFrame,
  overview,
  degrees,
  preset,
  transition,
  flight,
  type Camera,
  type Stop,
} from './camera';
import { contact, drag, isMapTap } from './controls';
import { MeasureBar, MeasureButton, RulerOverlay } from './Ruler';
import { initialMark, onMap, mapYards } from './measure';
import { PinDistances } from './PinDistances';
import { mappedGreen } from '../play/greenDistance';
import { OverheadPhoto } from './OverheadPhoto';
import { overhead } from './overhead';
import { Surface } from './Surface';
import { RouteOverlay } from './RouteOverlay';
import { GolferStyle } from './Golfer';

interface Props {
  hole: MappedHole;
  index: number;
  top: number;
  exit: () => void;
  play?: {
    traces: Traces;
    ball: Point;
    target: Point;
    yards: number;
    aim: (point: Point) => void;
    inspectPin: () => void;
    inspectTarget: () => void;
  };
}
export function Explorer(props: Props) {
  const [walker, setWalker] = useState(props.hole.tee);
  const [mark, setMark] = useState<Ground | null>(null);
  const [previous, setPrevious] = useState(props.hole);
  if (previous !== props.hole) {
    setPrevious(props.hole);
    setWalker(props.hole.tee);
    setMark(null);
  }
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <>
      <View
        style={{ flex: 1, overflow: 'hidden', backgroundColor: c.slate }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setSize({ width, height });
        }}
      >
        {size.width > 0 && size.height > 0 && (
          <MapView
            {...props}
            {...size}
            walker={walker}
            setWalker={setWalker}
            mark={mark}
            setMark={setMark}
          />
        )}
      </View>
      {mark && (
        <MeasureBar
          hole={props.hole}
          from={walker}
          mark={mark}
          move={setMark}
          close={() => setMark(null)}
        />
      )}
    </>
  );
}

function MapView({
  hole,
  index,
  top,
  play,
  exit,
  width,
  height,
  walker,
  setWalker,
  mark,
  setMark,
}: Props & {
  width: number;
  height: number;
  walker: Ground;
  setWalker: (p: Ground) => void;
  mark: Ground | null;
  setMark: (p: Ground | null) => void;
}) {
  const [flat, setFlat] = useState(false);
  const aerial = useMemo(() => overhead(hole, width, height, top), [hole, width, height, top]);
  const opening = useMemo(() => overview(hole, width, height, top), [hole, width, height, top]);

  const position = play ? toGround(hole, play.ball, play.yards) : walker;
  const following = play && (play.ball.y > 0 || play.ball.x !== 0);
  const initialStop = following ? 'Ball' : 'Hole';
  const initialCamera = () => (following ? preset(hole, 'Ball', position) : opening);
  const [cam, setCam] = useState(initialCamera);
  const [stop, setStop] = useState<Stop | null>(initialStop);
  const [move, setMove] = useState(false);
  const [info, setInfo] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [failed, setFailed] = useState(false);
  const unavailable = useCallback(() => setFailed(true), []);
  const [flying, setFlying] = useState(false);
  const raf = useRef(0);
  const reduce = useReducedMotion();
  const frame = useMemo(() => cameraFrame(cam, width, height, top), [cam, width, height, top]);
  const [locked, setLocked] = useState(false);
  const LockIcon = locked ? Lock : LockOpen;
  const activity = useRef<{
    from: ReturnType<typeof contact>;
    camera: Camera;
    count: number;
    tap: boolean;
    started: number;
  } | null>(null);
  const stopAnimation = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setFlying(false);
  }, []);
  const [lastHole, setLastHole] = useState(index);
  const [lastBall, setLastBall] = useState(play?.ball);
  if (lastBall !== play?.ball) {
    setLocked(false);
    setLastBall(play?.ball);
    setCam(initialCamera());
    setStop(initialStop);
    setFlying(false);
  }
  const [lastOpening, setLastOpening] = useState(opening);
  if (lastOpening !== opening) {
    setLastOpening(opening);
    if (lastHole === index && lastBall === play?.ball && stop === 'Hole') setCam(opening);
  }
  if (lastHole !== index) {
    setLocked(false);
    setLastHole(index);
    setCam(initialCamera());
    setStop(initialStop);
    setFlying(false);
  }
  if (reduce && flying) setFlying(false);
  useEffect(() => () => cancelAnimationFrame(raf.current), [index, reduce, play?.ball]);

  function animate(duration: number, sample: (t: number) => Camera, finish?: () => void) {
    stopAnimation();
    if (reduce) {
      setCam(sample(1));
      finish?.();
      return;
    }
    let start: number | undefined;
    function step(time: number) {
      start ??= time;
      const t = Math.min(1, (time - start) / duration);
      setCam(sample(0.5 - 0.5 * Math.cos(Math.PI * t)));
      if (t < 1) raf.current = requestAnimationFrame(step);
      else finish?.();
    }
    raf.current = requestAnimationFrame(step);
  }
  function go(place: Stop) {
    setStop(place);
    if (!play && !mark && place === 'Tee') setWalker(hole.tee);
    const next = place === 'Hole' ? opening : preset(hole, place, position);
    animate(450, (t) => transition(cam, next, t));
  }
  function fly() {
    if (flying) {
      stopAnimation();
      return;
    }
    setStop(null);
    animate(
      8500,
      (t) => (t < 0.1 ? transition(cam, opening, t * 10) : flight(hole, (t - 0.1) / 0.9, opening)),
      () => {
        setStop('Green');
        setFlying(false);
      },
    );
    setFlying(true);
  }
  function adjust(next: Partial<Camera>) {
    stopAnimation();
    setStop(null);
    setCam(bounded({ ...cam, ...next }));
  }
  function startGesture(e: GestureResponderEvent) {
    stopAnimation();
    const touches = e.nativeEvent.touches;
    if (touches.length)
      activity.current = {
        from: contact(touches),
        camera: cam,
        count: touches.length,
        tap: touches.length === 1 && !flying,
        started: e.nativeEvent.timestamp,
      };
  }
  function changeGesture(e: GestureResponderEvent) {
    const touches = e.nativeEvent.touches;
    const active = activity.current;
    if (!active || !touches.length) return;
    const to = contact(touches);
    if (active.count !== touches.length) {
      activity.current = { ...active, from: to, camera: cam, count: touches.length, tap: false };
      return;
    }
    if (active.tap && Math.hypot(to.x - active.from.x, to.y - active.from.y) < 5) return;
    active.tap = false;
    if (flat) return;
    setStop(null);
    setCam(drag(active.camera, active.from, to, height, move));
  }
  const pick = (x: number, y: number) => (flat ? aerial.pick({ x, y }) : frame.pick(x, y));
  function finishGesture(e: GestureResponderEvent) {
    const active = activity.current;
    activity.current = null;
    if (
      !active?.tap ||
      !isMapTap(active.from, e.nativeEvent, e.nativeEvent.timestamp - active.started)
    )
      return;
    const { locationX, locationY } = e.nativeEvent;
    if (play) {
      if (hitsTarget({ x: locationX, y: locationY })) {
        e.preventDefault();
        play.inspectTarget();
        return;
      }
      if (locked) return;
    }
    const p = pick(locationX, locationY);
    if (!p || !onMap(hole, p)) return;
    feedback();
    if (mark) setMark(p);
    else if (play) play.aim(toDemo(hole, p, play.yards));
    else {
      setWalker(p);
      setStop(null);
      if (!flat) animate(340, (t) => transition(cam, bounded({ ...cam, focus: p }), t));
    }
  }
  function earth() {
    void Linking.openURL(earthUrl(hole)).catch(() =>
      Alert.alert('Google Earth couldn’t open', 'Check your internet connection or try a browser.'),
    );
  }
  const ModeIcon = move ? Move : Orbit;
  const canFly = !reduce && height - top > 365;
  const aim = play && toGround(hole, play.target, play.yards);
  const pin = (flat ? aerial : frame).project(hole.pin);
  function hitsTarget(tap: Point) {
    const goal = aim && frame.project(aim);
    return (
      goal?.visible &&
      inLandingZone(tap, goal, 35, 22) &&
      !(pin.visible && prefersFlag(tap, pin, goal))
    );
  }
  function beginMeasure() {
    stopAnimation();
    const point = initialMark(hole, walker);
    const projected = frame.project(point);
    if (
      !flat &&
      (!projected.visible ||
        projected.x < 60 ||
        projected.x > width - 60 ||
        projected.y < top + 65 ||
        projected.y > height - 95)
    ) {
      setCam(opening);
      setStop('Hole');
    }
    setMark(point);
  }
  function switchMode() {
    stopAnimation();
    if (play) exit();
    else setFlat(!flat);
  }
  if (failed && !flat)
    return (
      <ScrollView
        style={{ flex: 1, marginTop: Math.max(top, 10) + (play ? 104 : 88) }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: space.gutter,
          paddingBottom: space.lg,
          gap: space.sm,
        }}
      >
        <Txt variant="heading">3D view unavailable</Txt>
        <Button label="View in 2D" onPress={switchMode} />
        <Button label="Retry 3D" secondary onPress={() => setFailed(false)} />
        <Button label="Open Google Earth" secondary onPress={earth} />
        {!play && <Button label="Back to setup" secondary onPress={exit} />}
      </ScrollView>
    );
  return (
    <>
      {flat ? (
        <OverheadPhoto frame={aerial} land={hole.land} />
      ) : (
        <Surface pin={hole.pin} frame={frame} onFail={unavailable} />
      )}
      <RouteOverlay
        flat={flat}
        frame={flat ? aerial : frame}
        width={width}
        height={height}
        position={position}
        hole={hole}
        hideRoute={!!mark}
        traces={play?.traces}
        aim={aim}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['#03111BF5', '#03111B44', '#03111B00', '#02141700', '#04111AEC']}
        locations={[0, 0.15, 0.28, 0.67, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[StyleSheet.absoluteFill, { touchAction: 'none' }]}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={startGesture}
        onResponderStart={({ nativeEvent }) => {
          if (activity.current && nativeEvent.touches.length > 1) activity.current.tap = false;
        }}
        onResponderMove={changeGesture}
        onResponderRelease={finishGesture}
        onResponderTerminate={() => {
          activity.current = null;
        }}
        accessible
        accessibilityRole={flat ? 'image' : 'adjustable'}
        accessibilityLabel={flat ? '2D course' : '3D course'}
        accessibilityHint={
          mark
            ? 'Tap to move the distance target.'
            : flat
              ? 'Tap to move your golfer'
              : 'Drag to orbit and tilt. Pinch to zoom or use the map buttons.'
        }
        accessibilityValue={
          flat ? undefined : { text: Math.round(cam.pitch / degrees) + ' degrees down' }
        }
        accessibilityActions={
          flat
            ? undefined
            : [
                { name: 'increment' },
                { name: 'decrement' },
                { name: 'left', label: 'Turn left' },
                { name: 'right', label: 'Turn right' },
                ...(play ? [{ name: 'landing', label: 'Check landing distances' }] : []),
              ]
        }
        onAccessibilityAction={(e) => {
          const name = e.nativeEvent.actionName;
          if (name === 'landing') play?.inspectTarget();
          else if (name === 'left' || name === 'right')
            adjust({ yaw: cam.yaw + (name === 'left' ? -1 : 1) * 30 * degrees });
          else adjust({ range: cam.range * (name === 'increment' ? 0.75 : 1.33) });
        }}
      />
      {pin.visible && pin.x >= 0 && pin.x < width && pin.y > 0 && pin.y < height + 27 && (
        <Tap
          accessibilityLabel="Check pin distance"
          onPress={({ nativeEvent: e }) => {
            stopAnimation();
            if (!play) return setShowPin(true);
            const tap = localTap(e);
            if (tap && hitsTarget({ x: pin.x - 20 + tap.x, y: pin.y - 39 + tap.y }))
              play.inspectTarget();
            else play.inspectPin();
          }}
          style={{ position: 'absolute', left: pin.x - 20, top: pin.y - 39, width: 54, height: 52 }}
        />
      )}
      {mark && (
        <RulerOverlay
          hole={hole}
          pinShape="flag"
          inspectPin={() => setShowPin(true)}
          from={walker}
          mark={mark}
          move={setMark}
          frame={flat ? aerial : frame}
          width={width}
          height={height}
          pick={pick}
          onDrag={(dragging) => {
            if (dragging) stopAnimation();
          }}
        />
      )}
      {!flat && (
        <View style={[s.stack, { right: 12, top: Math.max(top + 58, height * 0.31) }]}>
          <View style={s.glass}>
            <Tap
              style={s.icon}
              accessibilityLabel="Zoom in"
              onPress={() => adjust({ range: cam.range * 0.72 })}
            >
              <Plus color={c.pearl} size={20} />
            </Tap>
            <View style={{ backgroundColor: '#FFFFFF55', height: 1, marginHorizontal: 10 }} />
            <Tap
              style={s.icon}
              accessibilityLabel="Zoom out"
              onPress={() => adjust({ range: cam.range / 0.72 })}
            >
              <Minus color={c.pearl} size={20} />
            </Tap>
          </View>
          <Tap
            style={[s.icon, s.glass]}
            accessibilityLabel={move ? 'Switch to orbit' : 'Switch to pan'}
            onPress={() => setMove(!move)}
          >
            <ModeIcon size={21} color={move ? c.lightGold : c.pearl} />
          </Tap>
        </View>
      )}
      <View style={[s.stack, { left: 12, top: Math.max(top + 58, height * 0.31) }]}>
        <Tap
          accessibilityLabel="Open Google Earth"
          onPress={earth}
          style={[s.icon, s.glass, { paddingVertical: 7, gap: 2 }]}
        >
          <Globe color={c.pearl} size={21} />
        </Tap>
        <Tap
          accessibilityLabel="Map controls and golfer"
          onPress={() => {
            stopAnimation();
            setInfo(true);
          }}
          style={[s.icon, s.glass]}
        >
          <Info color={c.pearl} size={20} />
        </Tap>
        {canFly && !flat && (
          <Tap
            accessibilityLabel={flying ? 'Pause flyover' : 'Fly over hole'}
            onPress={fly}
            style={[s.icon, s.glass]}
          >
            {flying ? (
              <Pause color={c.lightGold} size={19} />
            ) : (
              <Play color={c.lightGold} size={19} fill={c.lightGold} />
            )}
          </Tap>
        )}
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: play ? 7 : 3,
          left: 12,
          right: 12,
          gap: 5,
          alignItems: 'center',
        }}
        pointerEvents="box-none"
      >
        <View style={styles.row}>
          {!flat && (
            <View style={[styles.row, s.glass, { gap: 0, padding: 2 }]}>
              {(['Hole', play ? 'Ball' : 'Tee', 'Green'] as const).map((place) => (
                <Tap
                  key={place}
                  style={[
                    s.icon,
                    {
                      backgroundColor: stop === place ? c.lightGold : 'transparent',
                      borderRadius: 24,
                      paddingHorizontal: width < 360 ? 10 : 15,
                    },
                  ]}
                  accessibilityState={{ selected: stop === place }}
                  accessibilityLabel={place + ' camera'}
                  onPress={() => go(place)}
                >
                  {place === 'Hole' ? (
                    <MapIcon size={20} color={stop === place ? c.navy : c.pearl} />
                  ) : place === 'Green' ? (
                    <Flag size={20} color={stop === place ? c.navy : c.pearl} />
                  ) : (
                    <UserRound size={20} color={stop === place ? c.navy : c.pearl} />
                  )}
                </Tap>
              ))}
            </View>
          )}
          <Tap
            accessibilityLabel={flat ? 'Switch to 3D' : 'Switch to 2D'}
            style={[s.glass, s.icon, { paddingHorizontal: 12 }]}
            onPress={switchMode}
          >
            <Txt variant="strong">{flat ? '3D' : '2D'}</Txt>
          </Tap>
          {!play && !mark && <MeasureButton compact={!flat && width < 375} open={beginMeasure} />}
          {play && (
            <Tap
              accessibilityLabel={locked ? 'Unlock aim' : 'Lock aim'}
              accessibilityState={{ selected: locked }}
              style={[s.glass, s.icon, locked && { backgroundColor: c.lightGold }]}
              onPress={() => setLocked(!locked)}
            >
              <LockIcon size={19} color={locked ? c.navy : c.lightGold} />
            </Tap>
          )}
        </View>
        <Txt
          maxFontSizeMultiplier={1.15}
          variant="caption"
          style={{ fontSize: 10 }}
          color="#DFE7EC"
        >
          {hole.land.preview && !hole.land.preview.naip ? 'USGS imagery' : 'USDA NAIP'} · USGS 3DEP
          · © OpenStreetMap contributors
        </Txt>
      </View>
      {showPin && (
        <Sheet title={'Hole ' + (index + 1) + ' · Green'} close={() => setShowPin(false)}>
          <PinDistances
            source="Golfer"
            hole={hole}
            yards={mappedGreen(hole, walker)}
            legs={
              mark
                ? {
                    shot: Math.round(mapYards(walker, mark, hole)),
                    left: Math.round(mapYards(mark, hole.pin, hole)),
                  }
                : undefined
            }
          >
            <Button
              label={mark ? 'Back to measure' : 'Measure'}
              onPress={() => {
                setShowPin(false);
                if (!mark) beginMeasure();
              }}
            />
          </PinDistances>
        </Sheet>
      )}
      {info && (
        <Sheet title="Course explorer" close={() => setInfo(false)}>
          <Txt>
            {!flat && 'Drag to orbit and tilt. Pinch to zoom. Use two fingers to pan. '}
            {play
              ? 'Tap the course to aim a demo shot. Lock aim to explore without moving the target. Tap the ring for landing distances or the flag for the green.'
              : mark
                ? 'Tap the ground to move your target.'
                : 'Tap the ground to place your golfer.'}
          </Txt>
          {!play && (
            <Txt variant="caption" color={c.secondary}>
              Measure starts at your golfer. Tap or drag the target and open the distance bar to
              choose a layup or compare club carries. These map estimates use a single approximate
              tee for all colors.
            </Txt>
          )}
          {!flat && (
            <View style={styles.between}>
              {[
                { name: 'Rotate left', Icon: RotateCcw, change: { yaw: cam.yaw - 30 * degrees } },
                { name: 'Rotate right', Icon: RotateCw, change: { yaw: cam.yaw + 30 * degrees } },
                { name: 'Tilt up', Icon: ArrowUp, change: { pitch: cam.pitch - 15 * degrees } },
                { name: 'Tilt down', Icon: ArrowDown, change: { pitch: cam.pitch + 15 * degrees } },
              ].map(({ name, Icon, change }) => (
                <Tap
                  key={name}
                  style={[s.icon, s.glass, { flex: 1 }]}
                  accessibilityLabel={name}
                  onPress={() => {
                    adjust(change);
                    setInfo(false);
                  }}
                >
                  <Icon color={c.gold} size={20} />
                </Tap>
              ))}
            </View>
          )}
          <Button label="Open Google Earth" icon={ExternalLink} secondary onPress={earth} />
          <View style={styles.line} />
          <GolferStyle />
          <View style={styles.line} />
          <Txt variant="strong">About this map</Txt>
          <Txt variant="caption" color={c.secondary}>
            Bunker depth and grass height are illustrative. Rough and tall grass are estimated from
            mapped features and aerial photos. Check conditions on the course.
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            {hole.land.preview
              ? 'Public aerial photography and USGS elevation with OpenStreetMap routes, buildings and water where mapped. Tree positions are estimated from the image. Tree and building heights are illustrative. Routes and green positions are approximate. No verified scorecard or daily pins.'
              : hole.land.scenery
                ? 'September 2025 USDA aerial photography over USGS terrain. Tree locations are estimated from imagery. Water and building footprints are approximate and heights are illustrative. Tees change published lengths only. The mapped green center is not the daily pin.'
                : 'September 2025 USDA aerial photography over USGS terrain. Trees and buildings are estimated from 2016 lidar and mapped footprints. Water edges and channel widths are approximate. Features may have changed or be missing. The route, tee and flag positions are approximate. Changing tees changes scorecard yards only. Aiming and shots are simulated.'}
          </Txt>
          <Tap
            style={styles.row}
            onPress={() =>
              void Linking.openURL('https://www.openstreetmap.org/copyright').catch(() =>
                Alert.alert('Link unavailable'),
              )
            }
          >
            <Txt color={c.lightGold} variant="caption">
              © OpenStreetMap contributors · ODbL
            </Txt>
            <ExternalLink size={14} color={c.lightGold} />
          </Tap>
        </Sheet>
      )}
    </>
  );
}
const s = StyleSheet.create({
  stack: { position: 'absolute', gap: 9 },
  glass: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#FAFFFC70',
    backgroundColor: '#061621D9',
  },
  icon: { alignItems: 'center', justifyContent: 'center' },
});

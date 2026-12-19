import type { Traces } from '../play/flightPath';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, StyleSheet, View, type GestureResponderEvent } from 'react-native';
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
} from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c } from '@/ui/theme';
import { useReducedMotion } from '@/ui/useReducedMotion';
import { distance, type Point } from '../play/geometry';
import { eagle, type MappedHole, earthUrl, toGround, toDemo, type Ground } from './land';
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
import { contact, drag } from './controls';
import { MeasureBar, MeasureButton, RulerOverlay } from './Ruler';
import { initialMark, onMap } from './measure';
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
  play?: { traces: Traces; ball: Point; target: Point; yards: number; aim: (point: Point) => void };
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
  const [failed, setFailed] = useState(false);
  const unavailable = useCallback(() => setFailed(true), []);
  const [flying, setFlying] = useState(false);
  const raf = useRef(0);
  const reduce = useReducedMotion();
  const frame = useMemo(() => cameraFrame(cam, width, height), [cam, width, height]);
  const compact = height - top < 495;
  const activity = useRef<{
    from: ReturnType<typeof contact>;
    camera: Camera;
    count: number;
    tap: boolean;
  } | null>(null);
  const stopAnimation = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setFlying(false);
  }, []);
  const [lastHole, setLastHole] = useState(index);
  const [lastBall, setLastBall] = useState(play?.ball);
  if (lastBall !== play?.ball) {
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
        tap: touches.length === 1,
      };
  }
  function changeGesture(e: GestureResponderEvent) {
    const touches = e.nativeEvent.touches;
    const active = activity.current;
    if (!active || !touches.length) return;
    const to = contact(touches);
    if (active.count !== touches.length) {
      activity.current = { from: to, camera: cam, count: touches.length, tap: false };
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
    const tap = activity.current?.tap;
    activity.current = null;
    if (!tap) return;
    const { locationX, locationY } = e.nativeEvent;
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
  const hint = play
    ? '≈' + Math.round(distance(play.target, { x: 0, y: play.yards })) + ' yd left'
    : '';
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
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: 25,
          paddingTop: top + 42,
          gap: 10,
        }}
      >
        <Txt variant="heading">3D view unavailable</Txt>
        <Txt variant="caption" color={c.secondary}>
          You can still explore this hole in Google Earth or go back.
        </Txt>
        <Button label="View in 2D" onPress={switchMode} />
        <Button label="Retry 3D" onPress={() => setFailed(false)} />
        <Button label="Open Google Earth" secondary onPress={earth} />
        <Button label={play ? 'Back to play' : 'Back to setup'} secondary onPress={exit} />
      </View>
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
        aim={play && toGround(hole, play.target, play.yards)}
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
              ]
        }
        onAccessibilityAction={(e) => {
          const name = e.nativeEvent.actionName;
          if (name === 'left' || name === 'right')
            adjust({ yaw: cam.yaw + (name === 'left' ? -1 : 1) * 30 * degrees });
          else adjust({ range: cam.range * (name === 'increment' ? 0.75 : 1.33) });
        }}
      />
      {mark && (
        <RulerOverlay
          hole={hole}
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
        {!compact && !!hint && (
          <Txt maxFontSizeMultiplier={1.15} variant="caption" style={s.hint}>
            {flying ? 'Flying to the green' : hint}
          </Txt>
        )}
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
            accessibilityLabel={
              flat ? 'Switch to 3D' : play ? 'Back to aerial view' : 'Switch to 2D'
            }
            style={[s.glass, s.icon, { paddingHorizontal: 12 }]}
            onPress={switchMode}
          >
            <Txt variant="strong">{flat ? '3D' : '2D'}</Txt>
          </Tap>
          {!play && !mark && <MeasureButton compact={!flat && width < 375} open={beginMeasure} />}
        </View>
        <Txt
          maxFontSizeMultiplier={1.15}
          variant="caption"
          style={{ fontSize: 10 }}
          color="#DFE7EC"
        >
          USDA NAIP · USGS 3DEP · © OpenStreetMap contributors
        </Txt>
      </View>
      {info && (
        <Sheet title="Course explorer" close={() => setInfo(false)}>
          <Txt>
            {!flat && 'Drag to orbit and tilt. Pinch to zoom. Use two fingers to pan. '}
            {play
              ? 'Tap the course to aim a demo shot.'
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
            September 2025 USDA aerial photography over USGS terrain.{' '}
            {hole.land === eagle ? 'Tree and roof shapes are estimates from 2016 lidar. ' : ''} The
            route, tee and flag positions are approximate. Changing tees changes scorecard yards
            only. Aiming and shots are simulated.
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
  hint: {
    textShadowColor: '#001726',
    textShadowRadius: 5,
    textShadowOffset: { width: 0, height: 1 },
    fontSize: 12,
  },
});

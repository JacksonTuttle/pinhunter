import { useIsFocused } from 'expo-router';
import type { Traces } from '../play/flightPath';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Linking,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Tap, Txt, styles, feedback } from '@/ui/components';
import {
  Map as MapIcon,
  Flag,
  Eye,
  UserRound,
  Info,
  Minus,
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
import { colors as c, space } from '@/ui/theme';
import { useReducedMotion } from '@/ui/useReducedMotion';
import {
  distance,
  inLandingZone,
  localTap,
  prefersFlag,
  roundViewport,
  shotDistances,
  stepAim,
  type Point,
} from '../play/geometry';
import {
  imageryCredit,
  type MappedHole,
  earthUrl,
  separation,
  terrainScale,
  toGround,
  toDemo,
  type Ground,
} from './land';
import {
  bounded,
  cameraFrame,
  gpsBallView,
  greenRelief,
  greenView,
  overview,
  degrees,
  preset,
  playerRange,
  transition,
  flyover,
  type Camera,
  type Stop,
} from './camera';
import { cameraHelp, stepGround, zoomLabel } from './controls';
import { useCameraGestures } from './useCameraGestures';
import { MapSteps } from './MapSteps';
import { MeasureBar, MeasureButton, RulerOverlay } from './Ruler';
import { initialMark, onMap, mapYards } from './measure';
import { PinDistances } from './PinDistances';
import { mappedGreen } from '../play/greenDistance';
import { OverheadPhoto } from './OverheadPhoto';
import { overhead } from './overhead';
import { WindIndicator } from './WindIndicator';
import { Surface } from './Surface';
import { RouteOverlay } from './RouteOverlay';
import { useGame } from '@/services/GameProvider';
import { GolferStyle } from './Golfer';

import type { Card } from '../play/yardages';
import type { SetFlag } from '../play/courseMarks';
import { HoleTools } from '../play/HoleTools';
import { HazardDistances } from '../play/HazardDistances';

interface Props {
  scout?: { card: Card; setFlag: SetFlag };
  hole: MappedHole;
  index: number;
  top: number;
  exit: () => void;
  gps?: {
    player: { position: Ground; accuracy: number } | null;
    mark: Ground | null;
    move: (point: Ground) => void;
    inspect: () => void;
    recorded: boolean;
    club?: string;
  };
  play?: {
    club: string;
    traces: Traces;
    ball: Point;
    target: Point;
    pin: Point;
    yards: number;
    beyond: number;
    aim: (point: Point) => void;
    tapMap: (point: Point) => void;
    selectGreen?: () => void;
    inspectPin: () => void;
    inspectTarget: () => void;
  };
}
export function Explorer(props: Props) {
  const [walker, setWalker] = useState(props.hole.tee);
  const [mark, setMark] = useState<Ground | null>(null);
  const [previous, setPrevious] = useState(props.hole);
  if (previous.way !== props.hole.way) {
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
            mark={props.gps ? props.gps.mark : mark}
            setMark={props.gps?.move ?? setMark}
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
          placeGolfer={() => {
            setWalker(mark);
            setMark(null);
          }}
        />
      )}
    </>
  );
}

function MapView({
  hole,
  scout,
  index,
  top,
  play,
  gps,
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
  setMark: (p: Ground) => void;
}) {
  const { anonymous } = useGame();
  const [flat, setFlat] = useState(false);
  const { height: screenHeight, fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  // Scout's ruler changes the visible crop, never the camera, picking rays or
  // gesture scale. Match the framing used for the same shot in Play.
  const { fitHeight, canvasHeight } = gps
    ? { fitHeight: height, canvasHeight: height }
    : roundViewport(screenHeight, bottom, fontScale);
  const aerial = useMemo(
    () => overhead(hole, width, fitHeight, top),
    [hole, width, fitHeight, top],
  );
  const opening = useMemo(
    () => overview(hole, width, fitHeight, top),
    [hole, width, fitHeight, top],
  );

  const fix = gps?.player;
  const position = play ? toGround(hole, play.ball, play.yards) : (fix?.position ?? walker);
  const following = !!fix || (play && (play.ball.y > 0 || play.ball.x !== 0));
  const initialStop = following ? 'Ball' : 'Hole';
  const ballView = () => gpsBallView(hole, position, mark ?? hole.pin, width, fitHeight, top);
  const initialCamera = () =>
    fix ? ballView() : following ? preset(hole, 'Ball', position) : opening;
  const [cam, setCam] = useState(initialCamera);
  const [stop, setStop] = useState<Stop | null>(initialStop);
  const [info, setInfo] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [failed, setFailed] = useState(false);
  const unavailable = useCallback(() => setFailed(true), []);
  const [flying, setFlying] = useState(false);
  const raf = useRef(0);
  const destination = useRef<Camera | null>(null);
  const reduce = useReducedMotion();
  const frame = useMemo(
    () => cameraFrame(cam, width, fitHeight, top, canvasHeight),
    [cam, width, fitHeight, top, canvasHeight],
  );
  const stopAnimation = useCallback(() => {
    cancelAnimationFrame(raf.current);
    destination.current = null;
    setFlying(false);
  }, []);
  // Follow a walk in Ball and Player views only. GPS drift must never reset a manual camera.
  const [anchor, setAnchor] = useState(fix?.position);
  const [dragging, setDragging] = useState(false);
  if (dragging && !mark) setDragging(false);
  if (
    fix &&
    !dragging &&
    !flying &&
    (stop === 'Player' || stop === 'Ball' || (!anchor && stop === 'Hole')) &&
    (!anchor || separation(anchor, position) > Math.max(5, fix.accuracy))
  ) {
    const next = stop === 'Player' ? 'Player' : 'Ball';
    setAnchor(position);
    setStop(next);
    setCam(next === 'Ball' ? ballView() : preset(hole, next, position, mark ?? hole.pin));
  }
  const [lastHole, setLastHole] = useState(hole);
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
    if (lastHole === hole && lastBall === play?.ball && stop === 'Hole') setCam(opening);
    if (fix && stop === 'Ball') setCam(ballView());
  }
  if (lastHole.way !== hole.way) {
    setLastHole(hole);
    setCam(initialCamera());
    setStop(initialStop);
    setFlying(false);
  }
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      destination.current = null;
    },
    [hole, play?.ball, anchor],
  );
  useEffect(() => {
    if (!reduce) return;
    // Complete a requested camera move, but stop a flyover at the current view.
    if (destination.current) setCam(destination.current);
    stopAnimation();
  }, [reduce, stopAnimation]);

  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') stopAnimation();
    });
    return () => {
      sub.remove();
      stopAnimation();
    };
  }, [focused, stopAnimation]);

  function animate(duration: number, sample: (t: number) => Camera, finish?: () => void) {
    stopAnimation();
    if (reduce) {
      setCam(sample(1));
      finish?.();
      return;
    }
    if (!finish) destination.current = sample(1);
    let start: number | undefined;
    let last = -Infinity;
    function step(time: number) {
      // Cap automated flyovers on high refresh rate phones. Leave gestures at native speed.
      if (finish && time - last < 1000 / 30 - 1) {
        raf.current = requestAnimationFrame(step);
        return;
      }
      last = time;
      start ??= time;
      const t = Math.min(1, (time - start) / duration);
      setCam(sample(0.5 - 0.5 * Math.cos(Math.PI * t)));
      if (t < 1) raf.current = requestAnimationFrame(step);
      else {
        destination.current = null;
        finish?.();
      }
    }
    raf.current = requestAnimationFrame(step);
  }
  function go(place: Stop) {
    setStop(place);
    if (!gps && !play && !mark && place === 'Tee') setWalker(hole.tee);
    const next =
      place === 'Hole'
        ? opening
        : place === 'Green'
          ? greenView(hole, width, fitHeight, top, true)
          : fix && place === 'Ball'
            ? ballView()
            : preset(hole, place, position, aim ?? mark ?? hole.pin);
    animate(450, (t) => transition(cam, next, t));
  }
  function fly() {
    if (flying) {
      stopAnimation();
      return;
    }
    setStop(null);
    animate(8500, flyover(hole, cam, opening), () => {
      setStop('Tee');
      setFlying(false);
    });
    setFlying(true);
  }
  function adjust(next: Partial<Camera>) {
    stopAnimation();
    setStop(null);
    setCam(bounded({ ...cam, ...next }));
  }
  const gestures = useCameraGestures({
    camera: cam,
    height: fitHeight,
    flying,
    onStart: stopAnimation,
    onMove: (next) => {
      if (flat) return;
      setStop(null);
      setCam(next);
    },
    onTap: tapGround,
  });
  const pick = (x: number, y: number) => (flat ? aerial.pick({ x, y }) : frame.pick(x, y));
  function tapGround(e: GestureResponderEvent) {
    const { locationX, locationY } = e.nativeEvent;
    if (play) {
      if (hitsTarget({ x: locationX, y: locationY })) {
        e.preventDefault();
        tapRing();
        return;
      }
    }
    const p = pick(locationX, locationY);
    if (!p || !onMap(hole, p)) return;
    if (gps && !fix) return;
    if (!play) {
      e.preventDefault();
      if (!mark || separation(mark, p) > 0.01) feedback();
      setMark(p);
    } else {
      // Consume the gesture before any controls under the tap can receive a click.
      e.preventDefault();
      play.tapMap(toDemo(hole, p, play.yards, play.beyond));
    }
  }
  function earth() {
    void Linking.openURL(earthUrl(hole)).catch(() =>
      Alert.alert('Google Earth couldn’t open', 'Check your internet connection or try a browser.'),
    );
  }
  const canFly = !reduce && height - top > 365;
  const compact = height - top < 340;
  const player = !flat && cam.player === 1;
  const zoom = zoomLabel(player ? playerRange : opening.range, cam.range * (cam.lens ?? 1));
  const changeZoom = (closer: boolean) =>
    adjust({ range: closer ? cam.range * 0.72 : cam.range / 0.72 });
  const distances = play && shotDistances(play.ball, play.target, play.pin);
  const aim = play
    ? toGround(hole, play.target, play.yards)
    : gps
      ? undefined
      : (mark ?? undefined);
  const pin = (flat ? aerial : frame).project(hole.pin);
  const selectGreen = play?.selectGreen;
  const contours = flat ? 0 : greenRelief(cam, hole);
  function tapRing() {
    if (selectGreen && aim && separation(aim, hole.pin) < 0.01) return selectGreen();
    play?.inspectTarget();
  }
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
    const point = initialMark(hole, position);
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
    if (gps || play) exit();
    else setFlat(!flat);
  }
  const sideInfo = !play && !flat && width < 360;
  const controlTop = Math.max(top + (play || gps ? 105 : 74), height * 0.31);
  const infoButton = (
    <Tap
      accessibilityLabel={anonymous ? 'Map controls' : 'Map controls and golfer'}
      onPress={() => {
        stopAnimation();
        setInfo(true);
      }}
      style={[s.icon, s.glass]}
    >
      <Info color={c.pearl} size={20} />
    </Tap>
  );
  if (failed && !flat)
    return (
      <ScrollView
        style={{ flex: 1, marginTop: Math.max(top, 10) + (play || gps ? 104 : 88) }}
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
        {!play && !gps && <Button label="Exit scouting" secondary onPress={exit} />}
      </ScrollView>
    );
  return (
    <>
      {flat ? (
        <OverheadPhoto frame={aerial} land={hole.land} />
      ) : (
        <Surface hole={hole} frame={frame} contours={contours} onFail={unavailable} />
      )}
      <RouteOverlay
        flat={flat}
        frame={flat ? aerial : frame}
        width={width}
        height={canvasHeight}
        fitHeight={fitHeight}
        position={position}
        hidePlayer={!!gps && !fix}
        hole={hole}
        routeOpacity={(gps && mark) || player ? 0 : 1 - contours}
        player={player}
        club={gps?.club ?? play?.club}
        traces={play?.traces ?? (aim && !flat ? { enabled: true } : undefined)}
        aim={aim}
      />
      <View
        style={[StyleSheet.absoluteFill, { touchAction: 'none' }]}
        {...gestures}
        accessible
        accessibilityRole={flat ? 'image' : 'adjustable'}
        accessibilityLabel={flat ? '2D course' : '3D course'}
        accessibilityHint={
          gps && !fix
            ? 'Waiting for a reliable GPS position.'
            : play
              ? cameraHelp
              : 'Tap the ground to measure from your position to the target and on to the green.'
        }
        accessibilityValue={flat ? undefined : { text: player ? 'Player view. ' + zoom : zoom }}
        accessibilityActions={
          flat
            ? undefined
            : [
                { name: 'increment' },
                { name: 'decrement' },
                { name: 'left', label: 'Turn left' },
                { name: 'right', label: 'Turn right' },
                { name: 'tiltUp', label: 'Tilt up' },
                { name: 'tiltDown', label: 'Tilt down' },
                ...(play ? [{ name: 'landing', label: 'Check landing distances' }] : []),
              ]
        }
        onAccessibilityAction={(e) => {
          const name = e.nativeEvent.actionName;
          if (name === 'landing') play?.inspectTarget();
          else if (name === 'left' || name === 'right')
            adjust({ yaw: cam.yaw + (name === 'left' ? -1 : 1) * 30 * degrees });
          else if (name === 'tiltUp' || name === 'tiltDown')
            adjust({ pitch: cam.pitch + (name === 'tiltUp' ? -1 : 1) * 15 * degrees });
          else if (name === 'increment' || name === 'decrement') changeZoom(name === 'increment');
        }}
      />
      {(!gps || fix) &&
        pin.visible &&
        pin.x >= 0 &&
        pin.x < width &&
        pin.y > 0 &&
        pin.y < height + 27 && (
          <Tap
            accessibilityLabel={
              selectGreen || gps?.recorded
                ? hole.mappedCenter
                  ? 'Aim at my flag'
                  : 'Aim at green center'
                : 'Check pin distance'
            }
            onPress={({ nativeEvent: e }) => {
              stopAnimation();
              if (gps) return gps.inspect();
              if (!play) return setShowPin(true);
              const tap = localTap(e);
              if (tap && hitsTarget({ x: pin.x - 20 + tap.x, y: pin.y - 39 + tap.y })) tapRing();
              else if (selectGreen) selectGreen();
              else play.inspectPin();
            }}
            style={{
              position: 'absolute',
              left: pin.x - 20,
              top: pin.y - 39,
              width: 54,
              height: 52,
            }}
          />
        )}
      {mark && (
        <RulerOverlay
          hole={hole}
          pinShape="flag"
          scoutGestures={gps ? undefined : gestures}
          inspectPin={gps?.inspect ?? (() => setShowPin(true))}
          from={position}
          mark={mark}
          move={setMark}
          frame={flat ? aerial : frame}
          width={width}
          height={height}
          pick={pick}
          onDrag={(dragging) => {
            if (gps) setDragging(dragging);
            if (dragging) stopAnimation();
          }}
        />
      )}
      {!flat && (
        <View pointerEvents="box-none" style={[s.stack, { right: space.md, top: controlTop }]}>
          {!compact && (
            <View style={s.glass}>
              <Tap style={s.icon} accessibilityLabel="Zoom in" onPress={() => changeZoom(true)}>
                <Plus color={c.pearl} size={20} />
              </Tap>
              <View style={{ backgroundColor: '#FFFFFF55', height: 1, marginHorizontal: 10 }} />
              <Tap style={s.icon} accessibilityLabel="Zoom out" onPress={() => changeZoom(false)}>
                <Minus color={c.pearl} size={20} />
              </Tap>
            </View>
          )}
          {sideInfo && infoButton}
        </View>
      )}
      <View
        pointerEvents="box-none"
        style={[s.stack, { left: space.md, alignItems: 'center', top: controlTop }]}
      >
        {!flat && <WindIndicator yaw={cam.yaw} onOpen={stopAnimation} />}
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
          left: space.sm,
          right: space.sm,
          gap: 5,
          alignItems: 'center',
        }}
        pointerEvents="box-none"
      >
        {contours > 0.5 && !compact && !flying && (
          <Txt
            variant="caption"
            style={{
              textAlign: 'center',
              textShadowColor: c.navy,
              textShadowRadius: 3,
              textShadowOffset: { width: 0, height: 1 },
            }}
            maxFontSizeMultiplier={1.25}
            accessibilityLabel="Estimated green slope. Arrows point downhill. Longer arrows indicate steeper slopes. Lighter areas are higher. Contours show about one foot of elevation change."
          >
            Arrows point downhill · ≈1 ft contours
          </Txt>
        )}
        <View style={[styles.row, { gap: width < 390 ? 5 : space.sm }]}>
          {!sideInfo && infoButton}
          {!flat && (
            <View style={[styles.row, s.glass, { gap: 0, padding: 2 }]}>
              {(['Hole', following ? 'Ball' : 'Tee', 'Player', 'Green'] as const).map((place) => (
                <Tap
                  key={place}
                  style={[
                    s.icon,
                    {
                      backgroundColor: stop === place ? c.lightGold : 'transparent',
                      borderRadius: 24,
                      paddingHorizontal: width < 390 ? 10 : 15,
                    },
                  ]}
                  disabled={!!gps && !fix && place === 'Player'}
                  accessibilityState={{ selected: stop === place }}
                  accessibilityLabel={place + ' camera'}
                  accessibilityHint={
                    place === 'Player' ? 'Look down the hole from behind the ball.' : undefined
                  }
                  onPress={() => go(place)}
                >
                  {place === 'Hole' ? (
                    <MapIcon size={20} color={stop === place ? c.navy : c.pearl} />
                  ) : place === 'Player' ? (
                    <Eye size={20} color={stop === place ? c.navy : c.pearl} />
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
            style={[s.glass, s.icon, { width: width < 360 ? 48 : 54 }]}
            onPress={switchMode}
          >
            <Txt variant="strong" maxFontSizeMultiplier={1.4}>
              {flat ? '3D' : '2D'}
            </Txt>
          </Tap>
          {!play && (!gps || fix) && !mark && (
            <MeasureButton compact={!flat && width < 470} open={beginMeasure} />
          )}
        </View>
        <Txt
          maxFontSizeMultiplier={1.15}
          variant="caption"
          style={{ fontSize: 10, textAlign: 'center', maxWidth: '100%' }}
          color="#DFE7EC"
        >
          {imageryCredit(hole.land)} · USGS 3DEP · © OpenStreetMap contributors
        </Txt>
      </View>
      {showPin && (
        <Sheet title={'Hole ' + (index + 1) + ' · Green'} close={() => setShowPin(false)}>
          <HoleTools card={scout?.card} index={index} hole={hole} setFlag={scout?.setFlag} scout>
            <PinDistances
              from={walker}
              source="Golfer"
              hole={hole}
              yards={mappedGreen(hole, walker)}
              legs={
                mark
                  ? {
                      shot: Math.round(mapYards(position, mark, hole)),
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
            <HazardDistances hole={hole} from={walker} to={mark ?? hole.pin} />
          </HoleTools>
        </Sheet>
      )}
      {info && (
        <Sheet title="Course explorer" close={() => setInfo(false)}>
          {gps && !mark ? (
            <Txt>
              {fix
                ? 'Tap the map to measure from your GPS position.'
                : 'Waiting for a reliable GPS position.'}
            </Txt>
          ) : play && distances ? (
            <MapSteps
              label="Move aim"
              value={
                distances.left
                  ? `Plan · ${distances.shot} yd to target · ${distances.left} yd left to ${hole.mappedCenter ? 'flag' : 'center'}`
                  : `Plan · ${distances.direct} yd to ${hole.mappedCenter ? 'my flag' : 'center'}`
              }
              step={(direction) => {
                const point = stepAim(play.target, play.yards + play.beyond, direction);
                return distance(point, play.target) > 0 ? point : null;
              }}
              move={play.aim}
            />
          ) : (
            <MapSteps
              label={mark ? 'Move target' : 'Move golfer'}
              value={
                mark
                  ? `Est. ${Math.round(mapYards(position, mark, hole))} yd to target · ${Math.round(mapYards(mark, hole.pin, hole))} yd left to ${hole.mappedCenter ? 'flag' : 'center'}`
                  : `Est. ${Math.round(mapYards(walker, hole.pin, hole))} yd to ${hole.mappedCenter ? 'my flag' : 'center'}`
              }
              step={(direction) => {
                const source = mark ?? walker;
                const point = stepGround(hole.land, source, hole.bearing, direction);
                return separation(point, source) > 0.001 ? point : null;
              }}
              move={(point) => {
                if (mark) setMark(point);
                else {
                  setWalker(point);
                  if (cam.player === 1) setCam({ ...cam, focus: point });
                }
              }}
            />
          )}
          <Txt variant="caption" color={c.secondary}>
            Forward follows the hole from tee to green, even when the camera turns.
          </Txt>
          {!flat && compact && (
            <View style={styles.between}>
              <Tap style={s.icon} accessibilityLabel="Zoom out" onPress={() => changeZoom(false)}>
                <Minus color={c.pearl} size={20} />
              </Tap>
              <Txt variant="caption" accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>
                {zoom}
              </Txt>
              <Tap style={s.icon} accessibilityLabel="Zoom in" onPress={() => changeZoom(true)}>
                <Plus color={c.pearl} size={20} />
              </Tap>
            </View>
          )}
          <Txt>
            {!flat && `${cameraHelp} Tap the eye for Player view behind the ball. `}
            {play
              ? selectGreen
                ? 'Tap the green to aim at the flag. Tap the yardage below the map for distances.'
                : 'Tap the ground to aim. Drag to look around without moving your target. Tap the ring for landing distances or the flag for the green.'
              : mark
                ? 'Tap the ground to move your target.'
                : 'Tap the ground to measure a shot.'}
          </Txt>
          {!play && !gps && (
            <Txt variant="caption" color={c.secondary}>
              Drag the ring to move your target. Drag elsewhere to pan in 3D. The blue arc is a
              planned shot. Open the distance bar to{' '}
              {anonymous
                ? 'choose a layup or move your golfer.'
                : 'choose a layup, compare clubs or move your golfer.'}{' '}
              These map estimates use one approximate tee for all colors.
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
          {!anonymous && (
            <>
              <GolferStyle />
              <View style={styles.line} />
            </>
          )}
          <Txt variant="strong">About this map</Txt>
          <Txt variant="caption" color={c.secondary}>
            3D shows slopes at {terrainScale}×. Elevation readings use the original terrain.
            {hole.land.detail &&
              hole.green &&
              ' In Green view, arrows point downhill. Longer arrows show steeper slopes. Light gold marks higher ground and dark teal marks lower ground. Lines are about one foot apart in elevation. These estimates are too coarse to read a putt.'}
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            {hole.mappedCenter
              ? 'You placed this flag manually.'
              : 'The flag marks the mapped center.'}{' '}
            Bunker depth and grass height are illustrative. Rough and tall grass are estimated from
            mapped features and aerial photos.
            {hole.land.paths.length > 0 && ' Cart paths are approximate and may be incomplete.'}
            {' Check conditions on the course.'}
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            {hole.land.preview
              ? 'Public aerial photography and USGS elevation with OpenStreetMap routes, buildings and water where mapped. Tree positions are estimated from the image. Tree and building heights are illustrative. Routes and green positions are approximate. No verified scorecard or daily pins.'
              : hole.land.scenery
                ? (imageryCredit(hole.land) === 'USGS imagery'
                    ? 'USGS imagery'
                    : 'September 2025 USDA aerial photography') +
                  ' over USGS terrain. Tree locations are estimated from lidar and imagery. Water and building footprints are approximate and heights are illustrative. Tees change published lengths only. The mapped green center is not the daily pin.'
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

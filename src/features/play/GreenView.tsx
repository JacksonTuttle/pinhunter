import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { GpsTracker } from './GpsTracker';
import type { InProgress } from './golf';
import { Pressable, View, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt, Tap, styles } from '@/ui/components';
import { ChevronRight, LocateFixed, RotateCcw } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c } from '@/ui/theme';
import { OverheadPhoto } from '../terrain/OverheadPhoto';
import { overhead } from '../terrain/overhead';
import { initialMark, onMap } from '../terrain/measure';
import { MeasureButton, MeasureBar, RulerOverlay } from '../terrain/Ruler';
import type { MappedHole, Ground } from '../terrain/land';
import { usePlayingDistance, PlaysLikeRow, AdjustmentSummary } from './PlayingConditions';
import { useGreenDistance, type GpsState } from './useGreenDistance';
import { GreenNumbers, GreenSummary } from './GreenNumbers';
import { maxAgeMs, maxErrorMeters } from './greenDistance';

const statusText = {
  locating: 'Finding your position…',
  weak: 'Low accuracy. Try a clear view of the sky.',
  away: 'Outside this hole. Check your hole number.',
  stale: 'Waiting for a fresh position…',
  paused: 'GPS paused',
  denied: 'Allow location in Settings to use GPS.',
  unavailable: 'Location unavailable. Check GPS settings.',
  unmapped: 'Green boundary unavailable.',
};

export function GreenInfo({
  active,
  close,
  start,
}: {
  active: boolean;
  close: () => void;
  start: () => void;
}) {
  return (
    <Sheet
      title="Green distances"
      close={close}
      footer={
        <Button
          label={active ? 'Done' : 'Start GPS'}
          icon={active ? undefined : LocateFixed}
          onPress={active ? close : start}
        />
      }
    >
      <Txt>
        Front, center and back are estimates to the mapped green along your line of play. The daily
        pin can move. Tap the center marker or the green yardages to see them up close.
      </Txt>
      <Txt color={c.secondary}>
        Measure from your position to a bunker or layup spot. Tap the map or drag the target, then
        open the yardages for club and layup options.
      </Txt>
      <Txt color={c.secondary}>
        Your position stays on this screen. GPS pauses when you leave it. No location history is
        saved.
      </Txt>
      <Txt variant="caption" color={c.secondary}>
        Readings need a fix under {maxAgeMs / 1000} seconds old with reported accuracy of{' '}
        {maxErrorMeters} m or better. Check course markers when in doubt.
      </Txt>
    </Sheet>
  );
}

function GreenMap({
  hole,
  reading,
  width,
  height,
  top,
  mark,
  move,
  inspectGreen,
}: {
  mark: Ground | null;
  move: (p: Ground) => void;
  inspectGreen: () => void;
  hole: MappedHole;
  reading: GpsState;
  width: number;
  height: number;
  top: number;
}) {
  const live = reading.status === 'ready' ? reading : undefined;
  const [dragFrame, freeze] = useState<ReturnType<typeof overhead> | null>(null);
  const frame =
    (live && mark && dragFrame) ||
    overhead(
      hole,
      width,
      height,
      top,
      live
        ? [...hole.boundary, live.position, ...(mark ? [mark] : [])]
        : [...hole.path, ...hole.boundary],
    );
  const project = frame.project;
  const center = project(hole.pin);
  const player = live && project(live.position);
  const line = hole.boundary
    .map(project)
    .map((p) => p.x + ',' + p.y)
    .join(' ');
  const route = live
    ? 'M' +
      project(live.position).x +
      ' ' +
      project(live.position).y +
      'L' +
      project(live.edges.back).x +
      ' ' +
      project(live.edges.back).y
    : 'M' +
      hole.path
        .map(project)
        .map((p) => p.x + ' ' + p.y)
        .join('L');
  return (
    <>
      <OverheadPhoto land={hole.land} frame={frame} />
      <LinearGradient
        pointerEvents="none"
        colors={['#04101DFB', '#04101D96', '#04101D10', '#04101D06', '#06141DC4']}
        locations={[0, 0.11, 0.31, 0.74, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={width} height={height} aria-hidden>
          <Polygon points={line} fill="#17382A55" stroke="#0E271A" strokeWidth={4} />
          <Polygon points={line} fill="#D4EEA535" stroke="#FFF1C6" strokeWidth={1.75} />
          {(!live || !mark) && (
            <>
              <Path d={route} fill="none" stroke="#05131D82" strokeWidth={3.5} />
              <Path
                d={route}
                fill="none"
                stroke={c.pearl}
                strokeWidth={1.6}
                strokeDasharray="3 5"
              />
            </>
          )}
          {live &&
            [live.edges.front, live.edges.back].map((p, i) => (
              <Circle
                key={i}
                cx={project(p).x}
                cy={project(p).y}
                r={4}
                stroke={c.navy}
                fill={c.lightGold}
                strokeWidth={1.6}
              />
            ))}
          <Circle
            cx={center.x}
            cy={center.y}
            r={6}
            fill={c.navy}
            stroke={c.lightGold}
            strokeWidth={2}
          />
          <Circle cx={center.x} cy={center.y} r={2.4} fill={c.lightGold} />
          {player && live && (
            <>
              <Circle
                cx={player.x}
                cy={player.y}
                r={live.accuracy * frame.scale}
                fill="#338FFF38"
                stroke="#9EDBFF"
                strokeWidth={1}
              />
              <Circle
                cx={player.x}
                cy={player.y}
                r={8}
                fill="#2877CE"
                stroke="#FFFFFF"
                strokeWidth={3}
              />
            </>
          )}
        </Svg>
      </View>
      {live && mark && (
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={({ nativeEvent: e }) => {
            const point = frame.pick({ x: e.locationX, y: e.locationY });
            if (onMap(hole, point)) move(point);
          }}
        />
      )}
      {live && (
        <Tap
          accessibilityLabel="Check green distances"
          accessibilityValue={{ text: 'GPS, approximately ' + live.center + ' yards to center' }}
          style={{
            position: 'absolute',
            left: center.x - 24,
            top: center.y - 24,
            width: 48,
            height: 48,
          }}
          onPress={inspectGreen}
        />
      )}
      {live && mark && (
        <RulerOverlay
          hole={hole}
          pinShape="center"
          inspectPin={inspectGreen}
          from={live.position}
          mark={mark}
          move={move}
          frame={frame}
          width={width}
          height={height}
          pick={(x, y) => frame.pick({ x, y })}
          onDrag={(active) => freeze(active ? frame : null)}
        />
      )}
      <View style={s.credits} pointerEvents="box-none">
        {live && !mark && (
          <View style={{ alignSelf: 'flex-end', marginBottom: 9 }}>
            <MeasureButton open={() => move(initialMark(hole, live.position))} />
          </View>
        )}
        <Txt
          variant="caption"
          style={{
            fontSize: 10,
            textAlign: 'center',
            textShadowColor: c.navy,
            textShadowRadius: 4,
          }}
          maxFontSizeMultiplier={1.2}
        >
          USDA NAIP · © OpenStreetMap contributors
        </Txt>
      </View>
    </>
  );
}
export function GreenView({
  round,
  hole,
  paused,
  onTracking,
  score,
  stop,
}: {
  round: InProgress;
  hole: MappedHole;
  paused: boolean;
  onTracking: (active: boolean) => void;
  score: () => void;
  stop: () => void;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [mark, setMark] = useState<Ground | null>(null);
  const { reading, retry } = useGreenDistance(hole, paused);
  const live = reading.status === 'ready' ? reading : null;
  const estimate = usePlayingDistance(hole.land, live?.position, hole.pin, live?.center ?? 0);
  const [showGreen, setShowGreen] = useState(false);
  if (!live && showGreen) setShowGreen(false);
  const inspectGreen = () => setShowGreen(true);
  return (
    <View style={styles.screen}>
      <View
        style={{ flex: 1, overflow: 'hidden' }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setSize({ width, height });
        }}
      >
        {size.width > 0 && size.height > 0 && (
          <GreenMap
            key={live ? 'ready' : 'waiting'}
            mark={mark}
            move={setMark}
            inspectGreen={inspectGreen}
            {...size}
            top={top}
            hole={hole}
            reading={reading}
          />
        )}
      </View>
      {live && mark && (
        <MeasureBar
          hole={hole}
          from={live.position}
          mark={mark}
          move={setMark}
          close={() => setMark(null)}
        />
      )}
      <LinearGradient
        colors={[c.slate, c.navy]}
        style={[s.panel, { paddingBottom: Math.max(bottom, 14) }]}
      >
        {reading.status === 'ready' ? (
          <Tap
            accessibilityLabel="Open GPS green distances"
            accessibilityValue={{
              text: `Estimated yards. Front ${reading.front}, center ${reading.center}, back ${reading.back}. GPS accuracy plus or minus ${reading.errorYards} yards.`,
            }}
            onPress={inspectGreen}
          >
            <View style={[styles.between, { paddingTop: 14 }]}>
              <Txt variant="label" color={c.lightGold}>
                GREEN · EST. YD
              </Txt>
              <View style={[styles.row, { gap: 5 }]}>
                <LocateFixed size={14} color={c.mint} />
                <Txt variant="caption" color={c.mint}>
                  GPS ±{reading.errorYards} yd
                </Txt>
                <ChevronRight size={16} color={c.secondary} />
              </View>
            </View>
            <GreenNumbers yards={reading} fixed />
          </Tap>
        ) : (
          <>
            <View style={[styles.row, { minHeight: 44 }]}>
              <Txt
                variant="caption"
                color={c.lightGold}
                style={{ flex: 1 }}
                accessibilityLiveRegion="polite"
              >
                {statusText[reading.status]}
              </Txt>
              {['denied', 'stale', 'unavailable'].includes(reading.status) && (
                <Tap
                  accessibilityLabel="Retry GPS"
                  style={{ alignItems: 'center', justifyContent: 'center' }}
                  onPress={retry}
                >
                  <RotateCcw size={21} color={c.lightGold} />
                </Tap>
              )}
            </View>
            <GreenNumbers yards={null} fixed />
          </>
        )}
        {live && !mark && <PlaysLikeRow estimate={estimate} center />}
        <View style={mark && live ? { display: 'none' } : undefined}>
          <GpsTracker onTracking={onTracking} round={round} hole={hole} mark={live} />
        </View>
        <View style={[styles.row, { gap: 12 }]}>
          <View style={{ flex: 1 }}>
            <Button label="Stop GPS" secondary onPress={stop} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Score" onPress={score} />
          </View>
        </View>
      </LinearGradient>
      {live && showGreen && (
        <Sheet title="Green distances" close={() => setShowGreen(false)}>
          <GreenSummary yards={live} source={'GPS ±' + live.errorYards + ' yd'} />
          <AdjustmentSummary estimate={estimate} />
        </Sheet>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  credits: { position: 'absolute', left: 14, right: 14, bottom: 8, alignItems: 'center' },
  panel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.stroke,
    paddingHorizontal: 18,
  },
});

import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Button, Options, Tap, Txt, feedback, styles } from '@/ui/components';
import { ArrowDown, ArrowUp, Minus, Plus, RotateCcw, RotateCw } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { useGame } from '@/services/GameProvider';
import { golfer } from '@/data/mock';
import { closestCarry } from '../play/bag';
import { WindIndicator } from '../terrain/WindIndicator';
import { Surface } from '../terrain/Surface';
import { OverheadPhoto } from '../terrain/OverheadPhoto';
import { cameraHelp, stepGround, zoomLabel } from '../terrain/controls';
import { usePlayingDistance, PlaysLikeRow } from '../play/PlayingConditions';
import { useCameraGestures } from '../terrain/useCameraGestures';
import { MapSteps } from '../terrain/MapSteps';
import { bounded, cameraFrame, degrees, type Camera } from '../terrain/camera';
import { mapYards } from '../terrain/measure';
import { interpolate, separation, terrainScale, type Land, type Ground } from '../terrain/land';

export function CourseOverview({ land, top }: { land: Land; top: number }) {
  const { width: east, depth: south } = land.area;
  const initial = {
    land,
    wholeCourse: true,
    focus: { x: east / 2, z: south / 2 },
    pitch: 50 * degrees,
    range: Math.max(east, south) * 0.85,
    yaw: 0,
  };
  const [camera, move] = useState<Camera>(initial);
  const [size, resize] = useState(0);
  const [mode, setMode] = useState<'2D' | '3D'>('3D');
  const [failed, fail] = useState(false);
  const [points, mark] = useState<Ground[]>([]);
  const [landing, aim] = useState<Ground | null>(null);
  const [endpoint, selectEndpoint] = useState<'Start' | 'End' | 'Target'>('End');
  const { data } = useGame();
  const [step, setStep] = useState<5 | 25>(25);
  const unavailable = useCallback(() => fail(true), []);
  const flat = mode === '2D';
  const width = size || 1;
  const frame = cameraFrame(camera, width, width);
  const scale = width / camera.range;
  const center = {
    x: width / 2 + (east / 2 - camera.focus.x) * scale,
    y: width / 2 + (south / 2 - camera.focus.z) * scale,
    visible: true,
  };
  const project = (p: Ground) =>
    flat
      ? {
          x: width / 2 + (p.x - camera.focus.x) * scale,
          y: width / 2 + (p.z - camera.focus.z) * scale,
          visible: true,
        }
      : frame.project(p);
  const [a, b] = points;
  const start = a && project(a),
    end = b && project(b);
  const target = landing && project(landing);
  const firstLeg = target ?? end;
  const to = landing ?? b;
  const yards = a && to ? Math.round(mapYards(a, to, { land })) : 0;
  const left = b && landing ? Math.round(mapYards(landing, b, { land })) : 0;
  const rise = a && to ? Math.round((land.heightAt(to) - land.heightAt(a)) / 0.3048) : 0;
  const estimate = usePlayingDistance(land, a, to, yards);
  const club = closestCarry(data.bag ?? golfer.clubs, estimate?.adjusted ?? yards);
  const result = landing
    ? '≈' + yards + ' yd to target · ' + left + ' yd left'
    : b
      ? 'Est. ' + yards + ' yd · ' + (rise ? (rise > 0 ? '+' : '') + rise + ' ft' : 'Level')
      : a
        ? 'Tap the end point'
        : 'Tap two points to measure';
  const current =
    endpoint === 'Start'
      ? a
      : endpoint === 'Target' && a && b
        ? (landing ?? interpolate(a, b, 0.5))
        : (b ?? a);
  function clear() {
    mark([]);
    aim(null);
    selectEndpoint('End');
  }
  function place(point: Ground) {
    if (a && b) {
      aim(point);
      selectEndpoint('Target');
    } else {
      mark(a ? [a, point] : [point]);
      selectEndpoint('End');
    }
    feedback();
  }
  const gestures = useCameraGestures({
    camera,
    height: width,
    flat,
    onMove: move,
    onTap: tapGround,
  });
  function tapGround({ nativeEvent: e }: GestureResponderEvent) {
    const p = flat
      ? {
          x: camera.focus.x + (e.locationX - width / 2) / scale,
          z: camera.focus.z + (e.locationY - width / 2) / scale,
        }
      : frame.pick(e.locationX, e.locationY);
    if (p && p.x >= 0 && p.z >= 0 && p.x <= east && p.z <= south) place(p);
  }
  return (
    <ScrollView
      style={{ flex: 1, marginTop: Math.max(8, top) + 72 }}
      contentContainerStyle={s.body}
    >
      <View style={[styles.row, s.gutter]}>
        <View style={{ flex: 1 }}>
          <Options options={['2D', '3D'] as const} selected={mode} onSelect={setMode} />
        </View>
        <Tap
          style={s.control}
          onPress={() => {
            move(initial);
            clear();
          }}
        >
          <Txt color={c.lightGold}>Reset</Txt>
        </Tap>
      </View>
      <View style={[styles.between, s.gutter]}>
        <View style={{ flex: 1 }}>
          <Txt variant="strong">{result}</Txt>
          {b && (
            <Txt variant="caption" color={c.secondary}>
              {landing
                ? club
                  ? (data.bag ? 'Nearest carry · ' : 'Demo bag · ') + club.name
                  : 'No matching carry'
                : 'Tap a landing spot to see both distances.'}
            </Txt>
          )}
        </View>
        {a && (
          <Tap style={s.control} onPress={clear} accessibilityLabel="Clear measurement">
            <Txt color={c.lightGold}>Clear</Txt>
          </Tap>
        )}
      </View>
      <View style={s.square} onLayout={(e) => resize(e.nativeEvent.layout.width)}>
        {failed && !flat ? (
          <View style={[styles.group, s.gutter]}>
            <Txt variant="heading">3D view unavailable</Txt>
            <Button label="View in 2D" onPress={() => setMode('2D')} />
            <Button secondary label="Retry 3D" onPress={() => fail(false)} />
          </View>
        ) : (
          size > 0 && (
            <>
              {flat ? (
                <OverheadPhoto
                  land={land}
                  frame={{ center, angle: 0, width: east * scale, height: south * scale }}
                />
              ) : (
                <Surface frame={frame} onFail={unavailable} />
              )}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Svg width="100%" height="100%" aria-hidden>
                  {start?.visible && firstLeg?.visible && (
                    <Line
                      x1={start.x}
                      y1={start.y}
                      x2={firstLeg.x}
                      y2={firstLeg.y}
                      stroke={c.lightGold}
                      strokeWidth={2}
                    />
                  )}
                  {target?.visible && end?.visible && (
                    <Line
                      x1={target.x}
                      y1={target.y}
                      x2={end.x}
                      y2={end.y}
                      stroke={c.pearl}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                    />
                  )}
                  {[start, end, target].map(
                    (p, i) =>
                      p?.visible && (
                        <Circle
                          key={i}
                          cx={p.x}
                          cy={p.y}
                          r={6}
                          fill={i === 2 ? c.mint : i ? c.gold : c.pearl}
                          stroke={c.navy}
                          strokeWidth={2}
                        />
                      ),
                  )}
                </Svg>
              </View>
              <View
                style={[StyleSheet.absoluteFill, { touchAction: 'none' }]}
                accessible
                accessibilityLabel="Course overview. Tap two points to measure."
                accessibilityHint="Set the start and end, then tap a landing spot. Use the controls below to move each point."
                accessibilityValue={{
                  text: zoomLabel(initial.range, camera.range) + '. ' + result,
                }}
                {...gestures}
              />
              {!flat && (
                <View style={{ position: 'absolute', top: space.md, right: space.md }}>
                  <WindIndicator yaw={camera.yaw} />
                </View>
              )}
            </>
          )
        )}
      </View>
      <View style={[styles.between, s.gutter, { gap: space.xs }]}>
        {[
          { label: 'Zoom out', Icon: Minus, adjust: { range: camera.range * 1.32 } },
          { label: 'Zoom in', Icon: Plus, adjust: { range: camera.range / 1.32 } },
          { label: 'Rotate left', Icon: RotateCcw, adjust: { yaw: camera.yaw - 30 * degrees } },
          { label: 'Rotate right', Icon: RotateCw, adjust: { yaw: camera.yaw + 30 * degrees } },
          { label: 'Tilt up', Icon: ArrowUp, adjust: { pitch: camera.pitch - 15 * degrees } },
          { label: 'Tilt down', Icon: ArrowDown, adjust: { pitch: camera.pitch + 15 * degrees } },
        ]
          .slice(0, flat ? 2 : 6)
          .map(({ label, Icon, adjust }) => (
            <Tap
              key={label}
              accessibilityLabel={label}
              style={[s.control, { flex: 1 }]}
              onPress={() => move(bounded({ ...camera, ...adjust }))}
            >
              <Icon size={20} color={c.lightGold} />
            </Tap>
          ))}
      </View>
      <View style={[s.gutter, styles.group]}>
        {a && b && <PlaysLikeRow estimate={estimate} />}
        {a && current ? (
          <>
            <Options
              options={b ? (['Start', 'Target', 'End'] as const) : (['Start', 'End'] as const)}
              selected={endpoint}
              onSelect={(point) => {
                selectEndpoint(point);
                if (point === 'Target' && a && b && !landing) aim(interpolate(a, b, 0.5));
              }}
            />
            <MapSteps
              label={'Move ' + endpoint.toLowerCase()}
              value={
                b
                  ? result
                  : endpoint === 'Start'
                    ? 'Move the start, then select End to measure.'
                    : 'Choose a direction to place the end from the start.'
              }
              compass
              yards={step}
              step={(direction) => {
                const next = stepGround(land, current, 0, direction, step);
                return separation(current, next) > 0.001 ? next : null;
              }}
              move={(next) =>
                endpoint === 'Target'
                  ? aim(next)
                  : mark(endpoint === 'Start' ? (b ? [next, b] : [next]) : [a, next])
              }
            />
            <Options
              options={[5, 25] as const}
              selected={step}
              label={(n) => n + ' yd steps'}
              onSelect={setStep}
            />
          </>
        ) : (
          <Button secondary label="Start at map center" onPress={() => place(camera.focus)} />
        )}
      </View>
      <View style={[s.gutter, { gap: space.sm }]}>
        <Txt variant="caption" color={c.secondary}>
          {flat
            ? 'Drag to pan. Pinch to zoom.'
            : cameraHelp +
              ' 3D shows slopes at ' +
              terrainScale +
              '×. Elevation readings stay unscaled.'}
        </Txt>
        <Txt variant="caption" color={c.secondary}>
          {land.preview && !land.preview.naip ? 'USGS imagery' : 'USDA NAIP'} · USGS terrain · ©
          OpenStreetMap contributors. Water, buildings, trees and rough are approximate. Bunker
          depth, grass height and building heights are illustrative.
          {land.paths.length > 0 && ' Cart paths are approximate and may be incomplete.'}
        </Txt>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: {
    gap: space.sm,
    paddingBottom: space.lg,
    maxWidth: 620,
    alignSelf: 'center',
    width: '100%',
  },
  control: { alignItems: 'center', justifyContent: 'center' },
  gutter: { paddingHorizontal: space.lg },
  square: {
    aspectRatio: 1,
    width: '100%',
    overflow: 'hidden',
    backgroundColor: c.slate,
    justifyContent: 'center',
  },
});

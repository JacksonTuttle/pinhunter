import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Button, Options, Tap, Txt, feedback, styles } from '@/ui/components';
import { ArrowDown, ArrowUp, Minus, Plus, RotateCcw, RotateCw } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { Surface } from '../terrain/Surface';
import { OverheadPhoto } from '../terrain/OverheadPhoto';
import { contact, drag, isMapTap, stepGround, zoomLabel } from '../terrain/controls';
import { MapSteps } from '../terrain/MapSteps';
import { bounded, cameraFrame, degrees, type Camera } from '../terrain/camera';
import { mapYards } from '../terrain/measure';
import { separation, type Land, type Ground } from '../terrain/land';

interface Gesture {
  start: ReturnType<typeof contact>;
  camera: Camera;
  time: number;
  tap: boolean;
}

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
  const [endpoint, selectEndpoint] = useState<'Start' | 'End'>('End');
  const [step, setStep] = useState<5 | 25>(25);
  const gesture = useRef<Gesture | null>(null);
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
  const yards = a && b ? Math.round(mapYards(a, b, { land })) : 0;
  const rise = a && b ? Math.round((land.heightAt(b) - land.heightAt(a)) / 0.3048) : 0;
  const result = b
    ? 'Est. ' + yards + ' yd · ' + (rise ? (rise > 0 ? '+' : '') + rise + ' ft' : 'Level')
    : a
      ? 'Tap the end point'
      : 'Tap two points to measure';
  const current = endpoint === 'Start' ? a : (b ?? a);
  function place(point: Ground) {
    mark(a && !b ? [a, point] : [point]);
    selectEndpoint('End');
    feedback();
  }
  function begin({ nativeEvent: e }: GestureResponderEvent) {
    if (!e.touches.length) return;
    gesture.current = {
      start: contact(e.touches),
      camera,
      time: e.timestamp,
      tap: e.touches.length === 1,
    };
  }
  function change(event: GestureResponderEvent) {
    const active = gesture.current;
    const touches = event.nativeEvent.touches;
    if (!active || !touches.length) return;
    const next = contact(touches);
    if (!!active.start.gap !== !!next.gap) {
      begin(event);
      if (gesture.current) gesture.current.tap = false;
      return;
    }
    if (Math.hypot(next.x - active.start.x, next.y - active.start.y) > 5) active.tap = false;
    if (active.tap) return;
    const view = flat ? { ...active.camera, yaw: 0, pitch: Math.PI / 2 } : active.camera;
    const moved = drag(view, active.start, next, width, flat);
    move(flat ? { ...active.camera, focus: moved.focus, range: moved.range } : moved);
  }
  function finish({ nativeEvent: e }: GestureResponderEvent) {
    const active = gesture.current;
    gesture.current = null;
    if (!active?.tap || !isMapTap(active.start, e, e.timestamp - active.time)) return;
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
            mark([]);
            selectEndpoint('End');
          }}
        >
          <Txt color={c.lightGold}>Reset</Txt>
        </Tap>
      </View>
      <Txt style={s.gutter} variant="strong">
        {result}
      </Txt>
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
                  {start?.visible && end?.visible && (
                    <Line
                      x1={start.x}
                      y1={start.y}
                      x2={end.x}
                      y2={end.y}
                      stroke={c.pearl}
                      strokeWidth={2}
                    />
                  )}
                  {[start, end].map(
                    (p, i) =>
                      p?.visible && (
                        <Circle
                          key={i}
                          cx={p.x}
                          cy={p.y}
                          r={6}
                          fill={i ? c.gold : c.pearl}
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
                accessibilityHint="Use the controls below the map to set and move both points."
                accessibilityValue={{
                  text: zoomLabel(initial.range, camera.range) + '. ' + result,
                }}
                onStartShouldSetResponder={() => true}
                onResponderTerminationRequest={() => false}
                onResponderGrant={begin}
                onResponderMove={change}
                onResponderRelease={finish}
                onResponderStart={(e) => {
                  if (e.nativeEvent.touches.length > 1 && gesture.current)
                    gesture.current.tap = false;
                }}
                onResponderTerminate={() => {
                  gesture.current = null;
                }}
              />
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
        {a && current ? (
          <>
            <Options
              options={['Start', 'End'] as const}
              selected={endpoint}
              onSelect={selectEndpoint}
            />
            <MapSteps
              label={endpoint === 'Start' ? 'Move start' : 'Move end'}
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
              move={(next) => mark(endpoint === 'Start' ? (b ? [next, b] : [next]) : [a, next])}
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
          {flat ? 'Drag to pan.' : 'Drag to orbit and tilt. Pan with two fingers.'} Pinch to zoom.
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

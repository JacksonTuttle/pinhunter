import { useRef, useState, type ReactNode } from 'react';
import { Pressable, View, TextInput } from 'react-native';
import Svg, { Circle, Polygon, Path } from 'react-native-svg';
import { useGame } from '@/services/GameProvider';
import { Button, Tap, Txt, styles, feedback } from '@/ui/components';
import { colors as c, space, radius } from '@/ui/theme';
import { OverheadPhoto } from '../terrain/OverheadPhoto';
import { MapSteps } from '../terrain/MapSteps';
import {
  mapHoles,
  separation,
  toDemo,
  toGround,
  type Ground,
  type MappedHole,
} from '../terrain/land';
import { localTap, maxBeyondCenter, type Point } from './geometry';
import { addNote, issues, validFlag, type CourseNote, type SetFlag } from './courseMarks';
import { holesFor, type Card } from './yardages';

type Props = {
  hole: MappedHole;
  card?: Card;
  index: number;
  setFlag?: SetFlag;
  scout?: boolean;
  children: ReactNode;
};

export function HoleTools(props: Props) {
  return props.card && props.setFlag ? (
    <Editor {...props} card={props.card} setFlag={props.setFlag} />
  ) : (
    props.children
  );
}
function Editor({
  hole,
  card,
  index,
  setFlag,
  scout,
  children,
}: Props & { card: Card; setFlag: SetFlag }) {
  const [editing, edit] = useState<'flag' | 'report' | null>(null);
  const [notice, notify] = useState('');
  const { commit, anonymous } = useGame();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  const [kind, choose] = useState<CourseNote['kind']>('Trees');
  const [detail, describe] = useState('');
  const yards = holesFor(card)[index]!.yards;
  const [point, move] = useState<Point>({ x: 0, y: 0 });
  function open(mode: typeof editing) {
    fail('');
    notify('');
    move(mode === 'flag' ? toDemo(hole, hole.pin, yards, maxBeyondCenter) : { x: 0, y: yards });
    edit(mode);
  }
  async function save() {
    if (lock.current) return;
    if (editing === 'flag') {
      if (error || !validFlag(hole, point, yards)) return;
      setFlag(point);
      feedback();
      edit(null);
      notify('Flag updated.');
      return;
    }
    if (!detail.trim()) return fail('Describe the correction so you can review it later.');
    const note = {
      card,
      index,
      kind,
      detail: detail.trim(),
      spot: point,
    };
    lock.current = true;
    setBusy(true);
    const ok = await commit((d) => ({ ...d, courseNotes: addNote(d.courseNotes, note) }));
    lock.current = false;
    setBusy(false);
    if (!ok) return fail('Couldn’t save the correction. Keep this open and retry.');
    feedback('success');
    describe('');
    edit(null);
    notify('Saved under Profile → Course corrections. Nothing was sent.');
  }
  if (!editing)
    return (
      <>
        {children}
        {!!notice && (
          <Txt color={c.mint} accessibilityLiveRegion="polite">
            {notice}
          </Txt>
        )}
        <View style={styles.line} />
        <Tap style={[styles.between, { flexWrap: 'wrap' }]} onPress={() => open('flag')}>
          <Txt variant="strong" color={c.lightGold}>
            Move flag
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            {scout ? 'Scout only' : 'This round'}
          </Txt>
        </Tap>
        {hole.mappedCenter && (
          <Tap
            onPress={() => {
              setFlag(undefined);
              notify('Back at mapped center.');
            }}
          >
            <Txt color={c.lightGold}>Reset to green center</Txt>
          </Tap>
        )}
        {!anonymous && (
          <Tap style={[styles.between, { flexWrap: 'wrap' }]} onPress={() => open('report')}>
            <Txt variant="strong">Report a map issue</Txt>
            <Txt variant="caption" color={c.secondary}>
              Save locally
            </Txt>
          </Tap>
        )}
      </>
    );
  const flag = editing === 'flag';
  return (
    <>
      <Txt variant="heading">{flag ? 'Move flag' : 'Map correction'}</Txt>
      <Txt color={c.secondary}>
        {flag
          ? 'Tap inside the green or adjust below. Your estimate applies only to ' +
            (scout ? 'this Scout session.' : 'this hole in this round.')
          : 'Mark the spot on the map. Saved on this device for review. The course map stays unchanged.'}
      </Txt>
      <SpotPicker
        {...{ hole, flag, point, yards }}
        disabled={busy}
        move={(p) => {
          fail('');
          move(p);
        }}
        invalid={fail}
      />
      {!flag && (
        <>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {issues.map((item) => (
              <Tap
                key={item}
                accessibilityState={{ selected: item === kind }}
                disabled={busy}
                onPress={() => choose(item)}
                style={{
                  justifyContent: 'center',
                  paddingHorizontal: space.sm,
                  borderBottomWidth: 2,
                  borderColor: kind === item ? c.gold : 'transparent',
                }}
              >
                <Txt color={kind === item ? c.lightGold : c.secondary}>{item}</Txt>
              </Tap>
            ))}
          </View>
          <Txt variant="strong">What should change?</Txt>
          <TextInput
            value={detail}
            editable={!busy}
            onChangeText={(t) => {
              describe(t);
              fail('');
            }}
            accessibilityLabel="Describe the map correction"
            placeholder="e.g. No trees behind the green"
            placeholderTextColor={c.secondary}
            maxLength={300}
            multiline
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            style={{
              color: c.pearl,
              padding: space.md,
              backgroundColor: c.elevated,
              borderRadius: radius.small,
              minHeight: 80,
              fontSize: 16,
            }}
          />
        </>
      )}
      {!!error && (
        <Txt color={c.danger} accessibilityRole="alert">
          {error}
        </Txt>
      )}
      <Button
        label={flag ? 'Use this flag' : busy ? 'Saving…' : 'Save correction'}
        onPress={save}
        disabled={busy || (flag && (!!error || !validFlag(hole, point, yards)))}
      />
      <Button secondary label="Cancel" disabled={busy} onPress={() => open(null)} />
    </>
  );
}

export function CorrectionPreview({ note }: { note: CourseNote }) {
  const hole = mapHoles(note.card)[note.index];
  if (!hole) return null;
  return (
    <SpotPicker
      hole={hole}
      point={note.spot}
      flag={false}
      yards={holesFor(note.card)[note.index]!.yards}
    />
  );
}

function SpotPicker({
  hole,
  point,
  move,
  flag,
  yards,
  invalid,
  disabled,
}: {
  hole: MappedHole;
  point: Point;
  move?: (p: Point) => void;
  flag: boolean;
  yards: number;
  invalid?: (text: string) => void;
  disabled?: boolean;
}) {
  const [width, resize] = useState(0);
  const height = !move ? 224 : flag ? 204 : 276;
  const size = flag ? 1 : 5;
  const base = hole.mappedCenter ?? hole.pin;
  const origin = flag ? base : toGround(hole, { x: 0, y: yards / 2 }, yards);
  const cos = Math.cos(hole.bearing),
    sin = Math.sin(hole.bearing);
  const extent = flag ? hole.boundary : [...hole.path, ...hole.boundary];
  const turn = (p: Ground) => ({
    x: (p.x - origin.x) * cos + (p.z - origin.z) * sin,
    y: (p.z - origin.z) * cos - (p.x - origin.x) * sin,
  });
  const span = (axis: 'x' | 'y') =>
    Math.max(1, ...extent.map((p) => Math.abs(turn(p)[axis]))) + (flag ? 4 : 45);
  const scale = Math.min(width / (2 * span('x')), height / (2 * span('y')));
  const project = (p: Ground) => ({
    x: width / 2 + turn(p).x * scale,
    y: height / 2 + turn(p).y * scale,
    visible: true,
  });
  const spot = toGround(hole, point, yards);
  const marker = project(spot);
  const { area } = hole.land;
  const frame = {
    center: project({ x: area.width / 2, z: area.depth / 2 }),
    angle: -hole.bearing,
    width: area.width * scale,
    height: area.depth * scale,
  };
  function candidate(p: Ground) {
    const next = toDemo(hole, p, yards, maxBeyondCenter);
    if (
      separation(p, toGround(hole, next, yards)) > 0.25 ||
      (flag && !validFlag(hole, next, yards))
    )
      return null;
    return next;
  }
  function offset(p: Ground, x: number, y: number) {
    return candidate({ x: p.x + x * cos - y * sin, z: p.z + x * sin + y * cos });
  }
  const delta = turn(spot);
  const offsetLabel = (distance: number, negative: string, positive: string) => {
    const amount = Math.abs(Math.round(distance));
    return amount ? amount + ' yd ' + (distance < 0 ? negative : positive) : '';
  };
  const value = flag
    ? [
        offsetLabel(delta.x / 0.9144, 'left', 'right'),
        offsetLabel(delta.y / 0.9144, 'toward back', 'toward front'),
      ]
        .filter(Boolean)
        .join(' · ') || 'Green center'
    : ['Route · ' + Math.round(point.y) + ' yd from tee', offsetLabel(point.x, 'left', 'right')]
        .filter(Boolean)
        .join(' · ');
  return (
    <>
      <Pressable
        accessible={false}
        disabled={!move || disabled}
        style={{ height, overflow: 'hidden', backgroundColor: c.navy }}
        onLayout={(e) => resize(e.nativeEvent.layout.width)}
        onPress={(e) => {
          const tap = localTap(e.nativeEvent);
          if (!move || !tap || !scale) return;
          const next = offset(origin, (tap.x - width / 2) / scale, (tap.y - height / 2) / scale);
          if (next) {
            feedback();
            move(next);
          } else
            invalid?.(
              flag ? 'Choose a spot inside the green.' : 'Choose a spot closer to this hole.',
            );
        }}
      >
        {width > 0 && (
          <View pointerEvents="none">
            <OverheadPhoto land={hole.land} frame={frame} portrait />
            <Svg
              style={{ position: 'absolute', top: 0, left: 0 }}
              width={width}
              height={height}
              aria-hidden
            >
              <Polygon
                points={hole.boundary
                  .map((p) => {
                    const q = project(p);
                    return q.x + ',' + q.y;
                  })
                  .join(' ')}
                fill="#0C322750"
                stroke={c.pearl}
                strokeWidth={2}
              />
              <Circle cx={project(base).x} cy={project(base).y} r={3} fill={c.pearl} />
              <Circle
                cx={marker.x}
                cy={marker.y}
                r={9}
                stroke={c.navy}
                strokeWidth={3}
                fill={c.gold}
              />
              <Circle cx={marker.x} cy={marker.y} r={3} fill={c.navy} />
              {flag && (
                <Path
                  d={'M' + marker.x + ' ' + (marker.y - 7) + 'v-29l19 6 -19 7'}
                  stroke={c.navy}
                  strokeWidth={2}
                  fill={c.gold}
                  strokeLinejoin="round"
                />
              )}
            </Svg>
          </View>
        )}
      </Pressable>
      <Txt variant="caption" color={c.secondary}>
        USDA NAIP · Toward the green is up
      </Txt>
      {move && !disabled && (
        <MapSteps
          label={flag ? 'Move flag' : 'Move marker'}
          value={value}
          yards={size}
          step={(dir) =>
            offset(
              spot,
              (dir === 'left' ? -1 : dir === 'right' ? 1 : 0) * size * 0.9144,
              (dir === 'forward' ? -1 : dir === 'back' ? 1 : 0) * size * 0.9144,
            )
          }
          move={move}
        />
      )}
    </>
  );
}

import { flightPath, type Traces } from '../play/flightPath';
import { Tracer } from '../play/Tracer';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { colors as c } from '@/ui/theme';
import { along, separation, type Ground, type MappedHole } from './land';
import type { Frame } from './camera';
import { Golfer } from './Golfer';

interface Props {
  flat: boolean;
  width: number;
  height: number;
  frame: Pick<Frame, 'project'>;
  hole: MappedHole;
  position: Ground;
  aim?: Ground;
  traces?: Traces;
  hideRoute?: boolean;
}

export function RouteOverlay({
  flat,
  frame,
  width,
  height,
  hole,
  position,
  aim,
  traces,
  hideRoute,
}: Props) {
  const { surfaceAt: heightAt } = hole.land;
  const start = frame.project(position),
    end = frame.project(hole.pin);
  const goal = aim && frame.project(aim);
  function trace(miss?: Traces['miss']) {
    if (!aim) return null;
    const startHeight = heightAt(position),
      endHeight = heightAt(aim);
    const peak = Math.min(30, separation(position, aim) * 0.16);
    return flightPath(
      { x: position.x, y: position.z },
      { x: aim.x, y: aim.z },
      (p, arc, t) => {
        const ground = { x: p.x, z: p.y };
        const altitude = startHeight + (endHeight - startHeight) * t + peak * arc;
        const projected = frame.project(ground, Math.max(0, altitude - heightAt(ground)));
        return {
          ...projected,
          visible:
            projected.visible &&
            Math.abs(projected.x) < width * 6 &&
            Math.abs(projected.y) < height * 6,
        };
      },
      miss,
    );
  }
  const size = Math.min(86, Math.max(55, height * 0.118));
  let path = '',
    connected = false;
  for (let j = 0; !hideRoute && j <= 60; j++) {
    const p = frame.project(along(hole, j / 60));
    if (!p.visible || Math.abs(p.x) > width * 6 || Math.abs(p.y) > height * 6) {
      connected = false;
      continue;
    }
    path += (connected ? ' L' : ' M') + p.x + ' ' + p.y;
    connected = true;
  }
  const segment = (a: typeof start, b: typeof start) =>
    'M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height} aria-hidden>
        {!!path && (
          <>
            <Path d={path} fill="none" stroke="#041F1F" strokeOpacity={0.35} strokeWidth={3.6} />
            <Path
              d={path}
              fill="none"
              stroke={aim ? c.lightGold : c.pearl}
              strokeOpacity={aim ? 0.64 : 0.93}
              strokeWidth={2.1}
              strokeDasharray="2 6"
              strokeLinecap="round"
            />
          </>
        )}
        {traces?.enabled && (
          <>
            <Tracer line={trace()} />
            {traces.miss && <Tracer line={trace(traces.miss)} miss />}
          </>
        )}
        {goal?.visible && (
          <>
            {start.visible && !traces?.enabled && (
              <>
                <Path d={segment(start, goal)} stroke="#162B2C88" strokeWidth={4} />
                <Path d={segment(start, goal)} stroke="white" strokeWidth={2} />
              </>
            )}
            {end.visible && (
              <Path d={segment(goal, end)} stroke="white" strokeWidth={2} strokeDasharray="3 5" />
            )}
            <Ellipse
              cx={goal.x}
              cy={goal.y}
              rx={35}
              ry={16}
              fill="#3CC8AB55"
              stroke="#8CF3D5"
              strokeWidth={1.4}
            />
            <Ellipse
              cx={goal.x}
              cy={goal.y}
              rx={10}
              ry={5}
              stroke="white"
              strokeWidth={3}
              fill="#11292A88"
            />
          </>
        )}
        {flat && end.visible && (
          <>
            <Ellipse
              cx={end.x}
              cy={end.y}
              rx={9}
              ry={4}
              stroke="#FFDF90"
              strokeWidth={1.4}
              fill="#162B3588"
            />
            <Path d={`M${end.x} ${end.y}v-25`} stroke="#17293A" strokeWidth={4} />
            <Path d={`M${end.x} ${end.y}v-25`} stroke="white" strokeWidth={2} />
            <Path
              d={`M${end.x} ${end.y - 25}l17 5 -17 7Z`}
              stroke="#745113"
              strokeWidth={0.8}
              fill="#FFCC55"
            />
            <Circle cx={end.x} cy={end.y} r={2.8} fill="#FFDF90" stroke="#132826" />
          </>
        )}
        {start.visible && (
          <>
            <Ellipse
              cx={start.x}
              cy={start.y}
              rx={17}
              ry={7.5}
              fill="#1638389A"
              stroke="white"
              strokeWidth={1.6}
            />
            <Circle cx={start.x} cy={start.y} r={3.3} fill="white" />
          </>
        )}
      </Svg>
      {start.visible && (
        <View
          style={{ position: 'absolute', left: start.x - size * 0.88, top: start.y - size * 0.93 }}
        >
          <Golfer size={size} />
        </View>
      )}
    </View>
  );
}

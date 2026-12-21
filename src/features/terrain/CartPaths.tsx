import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import type { Land } from './land';
import type { overhead } from './overhead';

export type PhotoFrame = Pick<ReturnType<typeof overhead>, 'angle' | 'width' | 'height' | 'center'>;

// Keep the SVG the size of the viewport even when zoomed in on a green.
// Stroke the same open centerlines as the terrain in local metres.
export function CartPaths({
  area,
  paths,
  frame,
  viewBox,
}: Pick<Land, 'area' | 'paths'> & { frame: PhotoFrame; viewBox?: string }) {
  const lines = useMemo(() => {
    const groups = new Map<number, string[]>();
    for (const { width, points } of paths) {
      const line = points.map(({ x, z }) => x.toFixed(2) + ' ' + z.toFixed(2)).join('L');
      if (!groups.has(width)) groups.set(width, []);
      groups.get(width)!.push('M' + line);
    }
    return Array.from(groups, ([width, parts]) => ({ width, d: parts.join(' ') }));
  }, [paths]);
  if (!lines.length) return null;
  const { center, angle, width, height } = frame;
  const transform = [
    `translate(${center.x} ${center.y})`,
    `rotate(${(angle * 180) / Math.PI})`,
    `translate(${-width / 2} ${-height / 2})`,
    `scale(${width / area.width} ${height / area.depth})`,
  ].join(' ');
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={viewBox}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      aria-hidden
    >
      <G transform={transform} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {lines.map(({ width: metres, d }) => (
          <G key={metres}>
            <Path d={d} stroke="#524C3D" strokeOpacity={0.54} strokeWidth={metres + 0.65} />
            <Path d={d} stroke="#CEC4AD" strokeOpacity={0.82} strokeWidth={metres} />
          </G>
        ))}
      </G>
    </Svg>
  );
}

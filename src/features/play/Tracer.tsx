import { Path, Circle } from 'react-native-svg';
import type { flightPath } from './flightPath';
export const flightColor = '#A1E2F2';
export const missColor = '#F3C572';
export function Tracer({
  line,
  miss = false,
}: {
  line: ReturnType<typeof flightPath>;
  miss?: boolean;
}) {
  if (!line?.path) return null;
  const stroke = miss ? missColor : flightColor;
  const dash = miss ? '5 6' : undefined;
  return (
    <>
      <Path
        d={line.path}
        fill="none"
        stroke="#04101D"
        strokeOpacity={0.65}
        strokeWidth={5}
        strokeDasharray={dash}
        strokeLinecap="round"
      />
      <Path
        d={line.path}
        fill="none"
        stroke={stroke}
        strokeOpacity={0.24}
        strokeWidth={7}
        strokeDasharray={dash}
        strokeLinecap="round"
      />
      <Path
        d={line.path}
        fill="none"
        stroke={stroke}
        strokeWidth={miss ? 2.6 : 2.8}
        strokeDasharray={dash}
        strokeLinecap="round"
      />
      {miss && line.end && (
        <Circle
          cx={line.end.x}
          cy={line.end.y}
          r={5}
          stroke="#322514"
          strokeWidth={1.7}
          fill={stroke}
        />
      )}
    </>
  );
}

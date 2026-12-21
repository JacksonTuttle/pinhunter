import { View } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from '@/ui/icons';
import { colors as c, radius, space } from '@/ui/theme';
import type { Direction } from '../play/geometry';

const steps = [
  ['left', ArrowLeft],
  ['forward', ArrowUp],
  ['back', ArrowDown],
  ['right', ArrowRight],
] as const;

export function MapSteps<T>({
  label,
  value,
  step,
  move,
  yards = 5,
  compass = false,
}: {
  label: string;
  value: string;
  step: (direction: Direction) => T | null;
  move: (next: T) => void;
  yards?: number;
  compass?: boolean;
}) {
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="strong">
        {label} · {yards} yd steps
      </Txt>
      <View style={styles.row}>
        {steps.map(([direction, Icon]) => {
          const point = step(direction);
          const name = compass
            ? { left: 'West', forward: 'North', back: 'South', right: 'East' }[direction]
            : direction;
          return (
            <Tap
              key={direction}
              accessibilityLabel={`${label} ${name.toLowerCase()} ${yards} ${yards === 1 ? 'yard' : 'yards'}`}
              accessibilityValue={{ text: value }}
              disabled={!point}
              haptic
              onPress={() => {
                if (point) move(point);
              }}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: c.elevated,
                borderRadius: radius.small,
              }}
            >
              {compass ? (
                <Txt variant="strong" color={c.lightGold}>
                  {name[0]}
                </Txt>
              ) : (
                <Icon size={20} color={c.lightGold} />
              )}
            </Tap>
          );
        })}
      </View>
      <Txt variant="caption" accessibilityLiveRegion="polite" color={c.secondary}>
        {value}
      </Txt>
    </View>
  );
}

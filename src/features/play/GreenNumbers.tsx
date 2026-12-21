import { View, useWindowDimensions } from 'react-native';
import { Divider, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import type { GreenYards } from './greenDistance';

const labels = { front: 'Front', center: 'Center', back: 'Back' };

export function GreenNumbers({
  yards,
  fixed = false,
}: {
  yards: GreenYards | null;
  fixed?: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  // Keep the GPS controls in reach. Its center marker opens the full-scale sheet.
  const stack = !fixed && (Math.min(width, 620) - 40) / fontScale < 250;
  return (
    <View
      style={[
        stack ? styles.group : [styles.metrics, { alignItems: 'flex-end' }],
        { paddingVertical: fixed ? space.xs : space.md },
      ]}
    >
      {(['front', 'center', 'back'] as const).map((key, i) => {
        const flag = key === 'center' ? yards?.flag : undefined;
        const value = flag ?? yards?.[key];
        const label = flag !== undefined ? 'My flag' : labels[key];
        const center = key === 'center';
        return (
          <View key={key} style={!stack && [styles.row, { flex: center ? 1.35 : 1, gap: 0 }]}>
            {!stack && i > 0 && <Divider />}
            <View
              style={stack ? [styles.between, { flexDirection: 'row-reverse' }] : styles.metric}
              accessible
              accessibilityLabel={
                label +
                (value === undefined ? ' unavailable' : ', approximately ' + value + ' yards')
              }
            >
              <Txt
                variant="number"
                maxFontSizeMultiplier={fixed ? 1.2 : undefined}
                color={center ? c.lightGold : c.pearl}
                style={center && { fontSize: 40 }}
              >
                {value ?? '—'}
              </Txt>
              <Txt
                variant="caption"
                color={c.secondary}
                maxFontSizeMultiplier={fixed ? 1.25 : undefined}
              >
                {label}
              </Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function GreenSummary({
  yards,
  source,
  routeEnd = false,
}: {
  yards: GreenYards;
  source: string;
  routeEnd?: boolean;
}) {
  return (
    <View style={{ alignItems: 'stretch', gap: space.xs }}>
      <Txt variant="caption" color={c.secondary} style={{ textAlign: 'center' }}>
        {source} · Estimated yards
      </Txt>
      <GreenNumbers yards={yards} />
      <Txt variant="caption" color={c.secondary} style={{ textAlign: 'center' }}>
        {yards.front === undefined ? 'Green edges unavailable. ' : ''}
        {yards.flag !== undefined
          ? 'Mapped center ' + yards.center + ' yd · Flag placed manually'
          : (routeEnd ? 'Center estimated from route end' : 'Mapped center') +
            ' · Daily pin unknown'}
      </Txt>
    </View>
  );
}

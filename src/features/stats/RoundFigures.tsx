import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { relativeLabel, totals, type Round } from '../play/golf';
import type { stats } from './metrics';

// Keep the three values consistent across the latest result and its scorecard.
export function RoundFigures({
  latest,
  summary,
  home = false,
}: {
  latest: Round;
  summary: NonNullable<ReturnType<typeof stats>>;
  home?: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const [lineHeight, setLineHeight] = useState(0);
  const scale = Math.max(fontScale, lineHeight / 18);
  const stacked = (Math.min(width, 620) - 2 * space.gutter) / scale < 264;
  const single = summary.scores.length === 1;
  const score = totals(latest);
  const figures: [string, number | string][] = single
    ? [
        ['Score', score.strokes],
        ['To par', relativeLabel(score.relative)],
        ['Putts', score.putts],
      ]
    : [
        ['Avg score', summary.average],
        ['Best', summary.best],
        home ? ['Rounds', summary.scores.length] : ['Avg putts', summary.putts],
      ];
  return (
    <View style={stacked ? styles.group : [styles.row, { alignItems: 'flex-start' }]}>
      {figures.map(([label, value], index) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}, ${value === 'E' ? 'even par' : value}`}
          style={
            stacked
              ? [styles.between, { flexWrap: 'wrap' }]
              : { flex: index === 0 ? 1.3 : 1, gap: space.xs }
          }
        >
          <Txt
            variant="caption"
            color={c.secondary}
            style={{ lineHeight: 18 }}
            onLayout={index === 0 ? (e) => setLineHeight(e.nativeEvent.layout.height) : undefined}
          >
            {label}
          </Txt>
          <Txt
            variant="number"
            color={index === 0 ? c.lightGold : c.pearl}
            style={!home && !stacked && { fontSize: 30 }}
          >
            {value}
          </Txt>
        </View>
      ))}
    </View>
  );
}

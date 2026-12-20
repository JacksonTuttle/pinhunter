import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Options, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { grid, type Distribution, type Target } from '../play/accuracy';

export function MissChart(values: Record<Target, Distribution>) {
  const [target, select] = useState<Target>('fairway');
  const { hits, misses, unknown, cells } = values[target];
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.between}>
        <Txt variant="heading" style={{ flexShrink: 1 }}>
          Miss patterns
        </Txt>
        <Txt variant="caption" color={c.secondary}>
          {misses} {misses === 1 ? 'miss' : 'misses'}
        </Txt>
      </View>
      <Options
        options={['fairway', 'gir'] as const}
        selected={target}
        onSelect={select}
        label={(k) => (k === 'fairway' ? 'Fairways' : 'Greens')}
      />
      {misses > 0 ? (
        <>
          <View style={{ gap: 6 }}>
            {grid.map((row, i) => (
              <View key={i} style={[styles.row, { gap: 6 }]}>
                {row.map((dir) => {
                  const cell = cells.find((cell) => cell.direction === dir);
                  const label = dir ?? 'Hit';
                  const value = cell ? cell.count + ' · ' + cell.percent + '%' : String(hits);
                  return (
                    <View
                      key={label}
                      style={[
                        s.cell,
                        {
                          backgroundColor: cell
                            ? `rgba(217,183,109,${0.055 + (cell.percent ?? 0) * 0.003})`
                            : '#103F3B',
                        },
                      ]}
                      accessible
                      accessibilityLabel={
                        cell
                          ? `${label}, ${cell.count} of ${misses} misses, ${cell.percent} percent`
                          : hits + ' hits'
                      }
                    >
                      <Txt
                        variant="caption"
                        style={{ textAlign: 'center' }}
                        color={cell?.count === 0 ? c.secondary : c.pearl}
                      >
                        {label}
                      </Txt>
                      <Txt
                        variant="strong"
                        style={{ textAlign: 'center' }}
                        color={!cell ? c.mint : cell.count ? c.lightGold : c.secondary}
                      >
                        {value}
                      </Txt>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
          <Txt variant="caption" color={c.secondary}>
            Count · share of all misses. Unspecified · {unknown} of {misses}. Read directions facing
            the target.
          </Txt>
        </>
      ) : (
        <Txt variant="caption" color={c.secondary}>
          {hits
            ? 'You hit every logged target in this selection.'
            : 'In Score, tap an arrow to record the direction of a miss. Choose “Miss only” to skip the direction.'}
        </Txt>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 65,
    padding: 5,
    borderRadius: 12,
  },
});

import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Options, Tap, Txt, styles } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { ChevronRight } from '@/ui/icons';
import { colors as c, radius, space } from '@/ui/theme';
import { initialTarget, type Patterns } from './metrics';
import { grid, type Target } from '../play/accuracy';

function countLabel(count: number) {
  return count + (count === 1 ? ' miss' : ' misses');
}

export function MissChart({
  patterns,
  simulated,
  extraGps,
  sample,
  tracked,
}: {
  patterns: Patterns;
  simulated: Patterns;
  extraGps: Record<Target, number>;
  sample: boolean;
  tracked: boolean;
}) {
  const [preview, setPreview] = useState(false);
  const logged = patterns.fairway.count + patterns.gir.count;
  const estimates = __DEV__ ? simulated.fairway.count + simulated.gir.count : 0;
  return (
    <View style={styles.group}>
      <Txt accessibilityRole="header" variant="heading">
        Miss patterns
      </Txt>
      {logged > 0 ? (
        <PatternGrid values={patterns} extraGps={extraGps} />
      ) : estimates > 0 ? (
        <DemoPatterns values={simulated} />
      ) : (
        <Txt color={c.secondary}>
          {sample
            ? 'These sample scorecards have no fairway or green results.'
            : tracked
              ? 'No clear result from these shots. Tap a hole on the saved scorecard to add a miss direction.'
              : 'No accuracy results yet. In Score, tap an arrow for a miss or the center for a hit. Choose “Miss only” to skip the direction.'}
        </Txt>
      )}
      {logged > 0 && estimates > 0 && (
        <Tap style={styles.between} onPress={() => setPreview(true)}>
          <Txt variant="strong" color={c.gold} style={{ flex: 1 }}>
            Demo shot patterns · {countLabel(simulated.fairway.misses + simulated.gir.misses)}
          </Txt>
          <ChevronRight color={c.gold} size={18} />
        </Tap>
      )}
      {preview && (
        <Sheet title="Demo shot patterns" close={() => setPreview(false)}>
          <DemoPatterns values={simulated} />
        </Sheet>
      )}
    </View>
  );
}

function DemoPatterns({ values }: { values: Patterns }) {
  return (
    <View style={styles.group}>
      <Txt variant="caption" color={c.lightGold}>
        Demo shot estimates · Excluded from personal stats
      </Txt>
      <PatternGrid values={values} />
    </View>
  );
}

function PatternGrid({
  values,
  extraGps,
}: {
  values: Patterns;
  extraGps?: Record<Target, number>;
}) {
  const [selected, select] = useState<Target>();
  const target = selected ?? initialTarget(values);
  const { hits, misses, unknown, cells } = values[target];
  const gps = extraGps?.[target] ?? 0;
  const name = target === 'fairway' ? 'fairway' : 'green';
  return (
    <View style={{ gap: space.sm }}>
      <Options
        options={['fairway', 'gir'] as const}
        selected={target}
        onSelect={select}
        label={(key) => {
          const title = key === 'fairway' ? 'Fairways' : 'Greens';
          return values[key].count ? title + ' · ' + countLabel(values[key].misses) : title;
        }}
      />
      {gps > 0 && (
        <Txt variant="caption" color={c.secondary}>
          Includes {gps} GPS {gps === 1 ? 'estimate' : 'estimates'} from tracked shots without a
          saved accuracy answer.
        </Txt>
      )}
      {misses > unknown ? (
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
                          ? `${label}, ${cell.count} of ${countLabel(misses)}, ${cell.percent} percent`
                          : hits + (hits === 1 ? ' hit' : ' hits')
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
            Count · share of all {name} misses. {unknown ? unknown + ' without a direction. ' : ''}
            Read directions facing the target.
          </Txt>
        </>
      ) : (
        <Txt variant="caption" color={c.secondary}>
          {unknown
            ? countLabel(unknown) +
              ' without a direction. Open the saved scorecard and choose an arrow on the hole to add one.'
            : hits
              ? hits + ' ' + name + (hits === 1 ? ' hit.' : 's hit.') + ' No misses recorded.'
              : target === 'fairway'
                ? 'No fairway results. Track the tee shot on a par 4 or 5, or log the result in Score.'
                : 'No green results. Track shots through the regulation approach or log the result in Score.'}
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
    borderRadius: radius.small,
  },
});

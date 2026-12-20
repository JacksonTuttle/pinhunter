import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { ChevronDown, ChevronUp, Minus, Plus } from '@/ui/icons';
import { colors as c, radius, space } from '@/ui/theme';
import type { shotQuestions } from './shotHints';
import type { Score } from './golf';
import {
  countedStrokes,
  countLabels,
  countSummary,
  countTotals,
  setCount,
  shotCounts,
} from './shortGame';

export function ShortGameFields({
  score,
  change,
  missed,
  questions,
  gps,
}: {
  score: Score;
  change: (update: (current: Score) => Score) => void;
  missed: boolean;
  questions: ReturnType<typeof shotQuestions>;
  gps: boolean;
}) {
  const [expanded, setExpanded] = useState<boolean>();
  const { width, fontScale } = useWindowDimensions();
  const summary = countSummary(score);
  const open = expanded ?? (missed || questions.length > 0 || !!summary);
  const full = countedStrokes(score) >= score.strokes - score.putts - 1;
  return (
    <View style={{ gap: space.xs }}>
      <Tap
        style={styles.between}
        accessibilityLabel="Short game and penalties"
        aria-expanded={open}
        accessibilityState={{ expanded: open }}
        onPress={() => setExpanded(!open)}
      >
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt variant="strong">Short game &amp; penalties</Txt>
          {!open && !!summary && (
            <Txt variant="caption" color={c.lightGold}>
              {summary}
            </Txt>
          )}
        </View>
        {open ? (
          <ChevronUp color={c.secondary} size={17} />
        ) : (
          <ChevronDown color={c.secondary} size={17} />
        )}
      </Tap>
      {open && (
        <>
          <Txt variant="caption" color={c.secondary}>
            Include these in Strokes. Tap — for zero or a number to clear it.
          </Txt>
          {shotCounts.map((key) => {
            const label = countLabels[key];
            const n = score[key];
            const clue = questions.find((q) => q.key === key)?.clue;
            const set = (value: number | undefined) => change((old) => setCount(old, key, value));
            return (
              <View key={key} style={width / fontScale < 360 ? { gap: space.xs } : styles.between}>
                <View style={{ flexShrink: 1 }}>
                  <Txt>{label}</Txt>
                  {clue && (
                    <Txt variant="caption" color={c.lightGold}>
                      {gps ? 'GPS' : 'Demo'} estimate · {clue}
                    </Txt>
                  )}
                </View>
                <View style={s.stepper}>
                  <Tap
                    haptic
                    disabled={!n}
                    accessibilityLabel={'Decrease ' + label.toLowerCase()}
                    onPress={() => set((n ?? 0) - 1)}
                    style={s.step}
                  >
                    <Minus color={c.pearl} size={18} />
                  </Tap>
                  <Tap
                    haptic
                    style={s.step}
                    accessibilityLabel={label + (n === undefined ? ', unanswered' : ', ' + n)}
                    accessibilityHint={n === undefined ? 'Record zero' : 'Clear this count'}
                    onPress={() => set(n === undefined ? 0 : undefined)}
                  >
                    <Txt variant="strong" color={n === undefined ? c.secondary : c.lightGold}>
                      {n ?? '—'}
                    </Txt>
                  </Tap>
                  <Tap
                    haptic
                    disabled={full}
                    accessibilityLabel={'Increase ' + label.toLowerCase()}
                    accessibilityHint={clue ? 'Map estimate. ' + clue : undefined}
                    onPress={() => set((n ?? 0) + 1)}
                    style={s.step}
                  >
                    <Plus color={c.pearl} size={18} />
                  </Tap>
                </View>
              </View>
            );
          })}
          {full && (
            <Txt variant="caption" color={c.secondary} accessibilityLiveRegion="polite">
              All strokes accounted for. Check Strokes and Putts to log more.
            </Txt>
          )}
        </>
      )}
    </View>
  );
}

export function ShortGameTotals({ scores }: { scores: Score[] }) {
  const totals = countTotals(scores);
  if (!totals.length) return null;
  return (
    <View style={styles.group}>
      <Txt variant="subheading" accessibilityRole="header">
        Short game &amp; penalties
      </Txt>
      {totals.map(({ key, total, holes }) => (
        <View key={key} style={[styles.between, { flexWrap: 'wrap' }]}>
          <Txt style={{ maxWidth: '100%' }}>{countLabels[key]}</Txt>
          <Txt variant="caption" color={c.lightGold}>
            {total} · {holes} {holes === 1 ? 'hole' : 'holes'} logged
          </Txt>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: c.elevated,
    borderRadius: radius.medium,
  },
  step: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
});

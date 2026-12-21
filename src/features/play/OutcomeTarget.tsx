import { View, StyleSheet } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Check,
  Target as Bullseye,
  X,
} from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { acceptReview, missKey, pendingReview, setOutcome, type Target } from './accuracy';
import type { Score } from './golf';

const spots = [
  ['Long', 1, 0, ArrowUp],
  ['Left', 0, 1, ArrowLeft],
  ['Right', 2, 1, ArrowRight],
  ['Short', 1, 2, ArrowDown],
  ['Hit', 1, 1, Bullseye],
] as const;
export function OutcomeTarget({
  field,
  score,
  change,
}: {
  field: Target;
  score: Score;
  change: (fn: (old: Score) => Score) => void;
}) {
  const label = field === 'gir' ? 'Green' : 'Fairway';
  const result =
    score[field] === undefined
      ? undefined
      : score[field]
        ? 'Hit'
        : (score[missKey[field]] ?? 'Miss');
  const review = pendingReview(score, field);
  const clear = (old: Score) => setOutcome(old, field, undefined);
  return (
    <View style={{ alignItems: 'center', minWidth: 136, maxWidth: '100%', gap: 6 }}>
      <Txt variant="strong">{label}</Txt>
      <View style={s.dial}>
        <View pointerEvents="none" style={s.ring} />
        {spots.map(([spot, x, y, Icon]) => {
          const active = result === spot;
          const hit = spot === 'Hit';
          const Glyph = active && hit ? Check : Icon;
          return (
            <Tap
              key={spot}
              haptic
              accessibilityLabel={
                hit
                  ? field === 'gir'
                    ? 'Green in regulation'
                    : 'Fairway hit'
                  : label + ' miss, ' + spot
              }
              accessibilityState={{ selected: active }}
              accessibilityHint={
                active ? (review ? 'Confirm this estimate' : 'Tap again to clear') : undefined
              }
              style={[
                s.spot,
                { top: y * 44, left: x * 44 },
                hit && !active && s.center,
                active && { backgroundColor: hit ? c.mint : c.gold },
              ]}
              onPress={() =>
                change(
                  active
                    ? review
                      ? (old) => acceptReview(old, field)
                      : clear
                    : (old) => setOutcome(old, field, hit, hit ? undefined : spot),
                )
              }
            >
              <Glyph
                size={hit ? 25 : 21}
                color={active ? c.navy : c.pearl}
                strokeWidth={hit ? 1.8 : 2}
              />
            </Tap>
          );
        })}
      </View>
      <Tap
        haptic
        style={[styles.row, { justifyContent: 'center', paddingHorizontal: 6, gap: 4 }]}
        accessibilityLabel={
          result
            ? 'Clear ' + label.toLowerCase()
            : 'Missed ' + label.toLowerCase() + ', direction unknown'
        }
        onPress={() => change(result ? clear : (old) => setOutcome(old, field, false))}
      >
        <Txt
          variant="caption"
          color={result === 'Hit' ? c.mint : result ? c.lightGold : c.secondary}
        >
          {result ?? 'Miss only'}
        </Txt>
        {result && <X size={14} color={c.secondary} />}
      </Tap>
    </View>
  );
}
const s = StyleSheet.create({
  dial: { width: 132, height: 132, borderRadius: 66, backgroundColor: c.slate },
  ring: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderRadius: 66,
    borderColor: '#527080',
    borderWidth: 1,
  },
  spot: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { backgroundColor: c.elevated, borderColor: c.stroke, borderWidth: 1 },
});

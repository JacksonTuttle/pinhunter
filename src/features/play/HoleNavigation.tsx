import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { Check, ChevronLeft, ChevronRight } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c, radius, space } from '@/ui/theme';
import { courseIndex, isScored, relativeLabel, type InProgress } from './golf';
import { cardSummary } from './scoring';
import { holesFor } from './yardages';

type Props = {
  round: InProgress;
  select: (slot: number) => void;
};

export function RoundTotal({
  tally,
  card,
}: {
  tally: ReturnType<typeof cardSummary>;
  card: () => void;
}) {
  const { width } = useWindowDimensions();
  const { strokes, relative, count } = tally;
  const holes = count + (count === 1 ? ' hole' : ' holes');
  return (
    <Tap
      accessibilityLabel="Open scorecard"
      accessibilityValue={{
        text: count
          ? `${strokes} strokes, ${relative === 0 ? 'even par' : Math.abs(relative) + (relative > 0 ? ' over par' : ' under par')}, ${holes} scored`
          : 'No holes scored',
      }}
      style={[s.center, { width: width < 360 ? 80 : 92 }]}
      onPress={card}
    >
      {count ? (
        <>
          <Txt
            variant="strong"
            style={s.total}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.12}
          >
            {strokes}{' '}
            <Txt variant="strong" style={s.total} color={c.lightGold}>
              {relativeLabel(relative)}
            </Txt>
          </Txt>
          <Txt
            variant="caption"
            style={s.caption}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.12}
            color={c.pearl}
          >
            Total · {holes}
          </Txt>
        </>
      ) : (
        <Txt variant="caption" color={c.lightGold} maxFontSizeMultiplier={1.15}>
          Scorecard
        </Txt>
      )}
    </Tap>
  );
}

export function HoleArrows({ round, select }: Props) {
  const prev = (round.index + round.length - 1) % round.length;
  const next = (round.index + 1) % round.length;
  return (
    <View style={[styles.row, s.controls]}>
      <Tap
        haptic
        accessibilityLabel="Previous hole"
        accessibilityValue={{ text: 'Hole ' + (courseIndex(round, prev) + 1) }}
        style={s.center}
        onPress={() => select(prev)}
      >
        <ChevronLeft size={22} color={c.lightGold} />
      </Tap>
      <View style={{ height: 18, width: 1, backgroundColor: c.stroke }} />
      <Tap
        haptic
        accessibilityLabel="Next hole"
        accessibilityValue={{ text: 'Hole ' + (courseIndex(round, next) + 1) }}
        style={s.center}
        onPress={() => select(next)}
      >
        <ChevronRight size={22} color={c.lightGold} />
      </Tap>
    </View>
  );
}

export function HolePicker({ round, select, close }: Props & { close: () => void }) {
  const holes = holesFor(round.card);
  return (
    <Sheet title="Change hole" close={close}>
      {(round.length === 18 ? [0, 9] : [0]).map((start) => {
        const { count } = cardSummary(round, true, start, start + 9);
        return (
          <View key={start} style={{ gap: space.sm }}>
            <View style={[styles.between, { flexWrap: 'wrap' }]}>
              <Txt variant="subheading">
                {courseIndex(round, start) === 0 ? 'Front nine' : 'Back nine'}
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                {count} of 9 scored
              </Txt>
            </View>
            {[0, 3, 6].map((offset) => (
              <View key={offset} style={[styles.row, { gap: space.sm }]}>
                {[0, 1, 2].map((column) => {
                  const slot = start + offset + column;
                  const index = courseIndex(round, slot);
                  const current = round.index === slot;
                  const scored = isScored(round, slot);
                  return (
                    <Tap
                      key={slot}
                      haptic={!current}
                      accessibilityLabel={'Go to hole ' + (index + 1)}
                      accessibilityValue={{
                        text:
                          'Par ' +
                          holes[index]!.par +
                          (scored ? ', ' + round.scores[slot]!.strokes + ' strokes' : ', unscored'),
                      }}
                      accessibilityState={{ selected: current }}
                      style={[s.cell, s.center, current && { backgroundColor: c.gold }]}
                      onPress={() => select(slot)}
                    >
                      <Txt
                        variant="strong"
                        style={{ fontSize: 18 }}
                        color={current ? c.navy : c.pearl}
                      >
                        {index + 1}
                      </Txt>
                      {scored && (
                        <Check
                          size={16}
                          color={current ? c.navy : c.mint}
                          style={{ position: 'absolute', right: space.sm }}
                        />
                      )}
                    </Tap>
                  );
                })}
              </View>
            ))}
          </View>
        );
      })}
      <Txt variant="caption" color={c.secondary}>
        A check marks a saved score. Switching holes keeps your drafts.
      </Txt>
    </Sheet>
  );
}

const s = StyleSheet.create({
  controls: { gap: 0, backgroundColor: c.overlay, borderRadius: radius.pill },
  center: { alignItems: 'center', justifyContent: 'center' },
  total: { fontSize: 19, letterSpacing: -0.4 },
  caption: { fontSize: 11, textShadowColor: c.navy, textShadowRadius: 4 },
  cell: { flex: 1, borderRadius: radius.small, backgroundColor: c.elevated, minHeight: 48 },
});

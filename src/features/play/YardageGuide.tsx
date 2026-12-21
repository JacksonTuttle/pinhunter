import { Alert, Linking, StyleSheet, View } from 'react-native';
import { Tap, Txt, styles, Options } from '@/ui/components';
import { ExternalLink } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import {
  type Card,
  type Tee,
  courses,
  teesFor,
  holesFor,
  layout,
  teeLabel,
  nines,
  openingNine,
  nineAt,
  nineLabel,
  routeCard,
  runCard,
} from './yardages';

const swatch: Partial<Record<Tee, string>> = {
  Black: '#03090F',
  Blue: '#58A6FF',
  White: '#FFF',
  Silver: '#BAC4CE',
  Gold: '#E5B858',
  Green: '#54B583',
  Red: '#EE6359',
};

export function NinePicker({
  card,
  select,
  both = false,
}: {
  card: Card;
  select: (card: Card, start: 0 | 9) => void;
  both?: boolean;
}) {
  const first = openingNine(card);
  if (!first) return null;
  const second = both ? nineAt(card, 9) : undefined;
  const names = nines(card);
  if (!second)
    return (
      <Options
        options={names}
        selected={first}
        onSelect={(name) => select(routeCard(card, name, card.backNine), 0)}
      />
    );
  return (
    <>
      {([0, 9] as const).map((start) => {
        const label = start === 0 ? 'Front nine' : 'Back nine';
        const yards = layout(9, card, start === 0 ? 1 : 10).yards;
        return (
          <View key={start} style={{ gap: space.xs }}>
            <View style={[styles.between, { flexWrap: 'wrap' }]}>
              <Txt variant="strong">{label}</Txt>
              <Txt variant="caption" color={c.secondary}>
                {yards.toLocaleString('en-US')} yd
              </Txt>
            </View>
            <Options
              options={names}
              selected={start === 0 ? first : second}
              accessibilityLabel={(name) => label + ', ' + name}
              onSelect={(name) =>
                select(
                  start === 0 ? routeCard(card, name, second) : routeCard(card, first, name),
                  start,
                )
              }
            />
          </View>
        );
      })}
    </>
  );
}

export function TeePicker({
  card,
  select,
  count,
  startHole = 1,
}: {
  card: Card;
  select: (card: Card) => void;
  count?: number;
  startHole?: 1 | 10;
}) {
  return (
    <View style={[styles.row, { alignItems: 'stretch', gap: 6 }]}>
      {teesFor(card).map((tee) => {
        const active = tee === card.tee;
        const next = { ...card, tee };
        return (
          <Tap
            key={tee}
            haptic={!active}
            accessibilityLabel={tee + ' tees'}
            accessibilityState={{ selected: active }}
            accessibilityValue={
              count ? { text: layout(count, next, startHole).yards + ' yards' } : undefined
            }
            style={[s.pill, active && s.selected]}
            onPress={() => select(next)}
          >
            <View style={[styles.row, { gap: 4 }]}>
              {swatch[tee] && <View style={[s.dot, { backgroundColor: swatch[tee] }]} />}
              <Txt
                variant="caption"
                color={active ? c.lightGold : c.pearl}
                maxFontSizeMultiplier={1.2}
                style={{ flexShrink: 1 }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {tee}
              </Txt>
            </View>
            {count && (
              <Txt
                variant="caption"
                maxFontSizeMultiplier={1.25}
                color={active ? c.lightGold : c.secondary}
              >
                {layout(count, next, startHole).yards.toLocaleString('en-US')}
              </Txt>
            )}
          </Tap>
        );
      })}
    </View>
  );
}

export function Eleventh({ card, select }: { card: Card; select: (card: Card) => void }) {
  if (card.version !== 'eagle-hills-2026') return null;
  const standard = holesFor({ ...card, short11: false })[10]!.yards;
  const short = holesFor({ ...card, short11: true })[10]!.yards;
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="strong">Hole 11 · Par 5</Txt>
      <Options
        options={[standard, short]}
        selected={card.short11 ? short : standard}
        label={(yard) => yard + ' yd · ' + (yard === short ? 'Short' : 'Standard')}
        onSelect={(yard) => select({ ...card, short11: yard === short })}
      />
      <Txt variant="caption" color={c.secondary}>
        Eagle Hills lists two lengths. Check the tee sign before choosing the shorter one.
      </Txt>
    </View>
  );
}

export function TeeDistances({ card, index }: { card: Card; index: number }) {
  return (
    <View style={styles.row}>
      {teesFor(card).map((tee) => {
        const selected = tee === card.tee;
        const yards = holesFor({ ...card, tee })[index]!.yards;
        return (
          <View
            key={tee}
            style={{ flex: 1, alignItems: 'center', gap: 3 }}
            accessible
            accessibilityLabel={tee + ' tees, ' + yards + ' yards'}
            accessibilityState={{ selected }}
          >
            <Txt variant="strong" color={selected ? c.lightGold : c.pearl}>
              {yards}
            </Txt>
            <Txt
              variant="caption"
              color={selected ? c.lightGold : c.secondary}
              style={selected && { textDecorationLine: 'underline' }}
            >
              {tee}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

export function YardageGuide({
  card,
  select,
  chooseShort,
  count = holesFor(card).length,
  startHole = 1,
}: {
  card: Card;
  chooseShort?: (short: boolean) => void;
  select?: (card: Card) => void;
  count?: number;
  startHole?: 1 | 10;
}) {
  const tees = teesFor(card);
  const columns = tees.map((tee) => layout(count, { ...card, tee }, startHole));
  const course = courses[card.version];
  const active = tees.indexOf(card.tee);
  const line = (label: string, values: (number | string)[], summary = false) => (
    <View key={label} style={s.line}>
      <Txt style={{ flex: 1 }} variant="caption" maxFontSizeMultiplier={1.2} color={c.secondary}>
        {label}
      </Txt>
      {values.map((v, i) => (
        <Txt
          key={i}
          variant="caption"
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.2}
          style={{
            flex: i === 0 ? 0.7 : 1.2,
            textAlign: 'right',
            fontFamily: summary ? 'Semi' : 'Medium',
          }}
          color={i === active + 1 ? c.lightGold : i === 0 ? c.secondary : c.pearl}
        >
          {v}
        </Txt>
      ))}
    </View>
  );
  return (
    <>
      <Txt variant="strong">
        {teeLabel(card)} · {columns[active]!.yards.toLocaleString('en-US')} yd
      </Txt>
      <Txt variant="caption" color={c.secondary}>
        Published lengths from each tee. Daily tee markers and pin positions can change. Check
        today’s setup on the course.
      </Txt>
      {card.version === runCard.version && openingNine(card) === 'The Links' && (
        <Txt variant="caption" color={c.secondary}>
          The Links totals here add up the individual holes. The printed card lists different
          totals.
        </Txt>
      )}
      {(nineAt(card, 0) === 'Great White' ||
        (count === 18 && nineAt(card, 9) === 'Great White')) && (
        <Txt variant="caption" color={c.secondary}>
          Great White’s Silver tees add up to 3,132 yd. The printed total is 3,112 yd.
        </Txt>
      )}
      {select && <TeePicker card={card} select={select} />}
      {card.version === 'eagle-hills-2026' &&
        (count === 18 || startHole === 10) &&
        (select || chooseShort ? (
          <Eleventh card={card} select={select ?? ((c) => chooseShort?.(c.short11))} />
        ) : (
          <Txt variant="caption" color={c.lightGold}>
            Hole 11 · {card.short11 ? 'Short' : 'Standard'} · {holesFor(card)[10]!.yards} yd. Also
            listed at {holesFor({ ...card, short11: !card.short11 })[10]!.yards} yd.
          </Txt>
        ))}
      {[0, 9]
        .filter((start) => start < count)
        .map((start) => (
          <View key={start}>
            {nineAt(card, start + startHole - 1) && (
              <Txt variant="strong">
                {count === 18 ? nineLabel(card, start) : nineAt(card, start + startHole - 1)}
              </Txt>
            )}
            {line('Hole', ['Par', ...tees], true)}
            {columns[0]!.holes
              .slice(start, start + 9)
              .map((h, i) =>
                line(String(i + start + startHole), [
                  h.par,
                  ...columns.map((col) => col.holes[i + start]!.yards),
                ]),
              )}
            {line(
              start || startHole === 10 ? 'In' : 'Out',
              [
                columns[0]!.holes.slice(start, start + 9).reduce((sum, h) => sum + h.par, 0),
                ...columns.map((col) =>
                  col.holes.slice(start, start + 9).reduce((sum, h) => sum + h.yards, 0),
                ),
              ],
              true,
            )}
          </View>
        ))}
      {count === 18 && line('Total', [columns[0]!.par, ...columns.map((col) => col.yards)], true)}
      {startHole === 1 && card.version === 'bay-hills-2026' && (
        <Txt variant="caption" color={c.secondary}>
          Hole 4 · Red tees. We use 269 yd from Golfify, which matches the published totals. The
          Nebraska Golf Association lists 369 yd. Check the tee sign before playing.
        </Txt>
      )}
      <Tap
        style={styles.row}
        onPress={() =>
          void Linking.openURL(course.source).catch(() =>
            Alert.alert('Couldn’t open course layout'),
          )
        }
      >
        <Txt variant="caption" color={c.lightGold} style={{ flexShrink: 1 }}>
          {course.credit} · {course.name}
          {course.credit === 'City of Papillion' ? ' layout' : ''}
        </Txt>
        <ExternalLink color={c.lightGold} size={15} />
      </Tap>
    </>
  );
}

const s = StyleSheet.create({
  pill: {
    flex: 1,
    backgroundColor: c.slate,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 8,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selected: { backgroundColor: '#282822', borderColor: c.gold },
  dot: { width: 10, height: 10, borderWidth: 1, borderColor: '#FFFFFF77', borderRadius: 5 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 33,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: c.stroke,
  },
});

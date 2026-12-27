import { mapReview } from '../play/mapReview';
import { useAccount } from '../account/AccountProvider';
import { router, useLocalSearchParams } from 'expo-router';
import { useFlaggedHole } from '../play/useFlaggedHole';
import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  cards,
  courses,
  defaultCard,
  selectCard,
  routeCard,
  nineLabel,
  nineAt,
  holesFor,
  type Card,
} from '@/features/play/yardages';
import { TeePicker, Eleventh, NinePicker } from '@/features/play/YardageGuide';
import { courseFor } from '@/features/play/golf';
import { Button, Tap, Txt, Demo, Screen, styles } from '@/ui/components';
import { ChevronLeft, ChevronRight, ChevronDown } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { Sheet } from '@/ui/Sheet';
import { Explorer } from './Explorer';
import { mapHoles, toGround, type Ground } from './land';
import { CourseScout } from '../courses/CourseScout';
import { ConditionsProvider } from '../play/PlayingConditions';
import { CourseOverview } from '../courses/CourseOverview';

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
export default function Scout() {
  const { member } = useAccount();
  const { preview, hole, version, tee, short11, routing, backNine } = useLocalSearchParams<{
    routing?: string;
    backNine?: string;
    preview?: string;
    hole?: string;
    version?: string;
    tee?: string;
    short11?: string;
  }>();
  // A saved preview link may now point to a playable course.
  const base =
    preview !== undefined
      ? cards.find((card) => courses[card.version].id === Number(preview))
      : cards.find((card) => card.version === version);
  if (preview !== undefined && !base)
    return <CourseScout siteId={Number(preview)} initialHole={Number(hole)} exit={leave} />;
  if (version !== undefined && !base)
    return (
      <Screen title="Course map unavailable" back demo={false}>
        <Txt>This link points to a course edition that isn’t available on this device.</Txt>
        <Button
          label={member ? 'Go to Play' : 'Back to courses'}
          onPress={() => router.replace(member ? '/play' : '/')}
        />
      </Screen>
    );
  const card = routeCard(selectCard(base ?? defaultCard, tee), routing, backNine);
  const initialHole = Number(hole);
  return (
    <PublishedScout
      initialCard={{ ...card, short11: card.version === defaultCard.version && short11 === '1' }}
      initialHole={
        Number.isInteger(initialHole) && initialHole >= 0 && initialHole < holesFor(card).length
          ? initialHole
          : 0
      }
    />
  );
}

function PublishedScout({ initialCard, initialHole }: { initialCard: Card; initialHole: number }) {
  const { top, bottom } = useSafeAreaInsets();
  const { member } = useAccount();
  const [index, setIndex] = useState(initialHole);
  const overview = index === -1;
  const [select, setSelect] = useState(false);
  const [card, setCard] = useState(initialCard);
  const scorecard = holesFor(card);
  const course = courseFor(card);
  const holes = mapHoles(card);
  const [flags, setFlags] = useState<Record<number, Ground | undefined>>({});
  const base = holes[index];
  const review = mapReview(base);
  const flag = base && flags[base.way];
  const yards = scorecard[index]?.yards ?? 0;
  const h = useFlaggedHole(base, flag, yards);
  const nine = nineAt(card, Math.max(index, 0));
  const land = holes[0]!.land;
  const feet = h ? Math.round((land.heightAt(h.pin) - land.heightAt(h.tee)) / 0.3048) : 0;
  return (
    <View style={styles.screen}>
      <ConditionsProvider area={land.area}>
        {h && review !== 'scoreOnly' ? (
          <Explorer
            hole={h}
            top={top}
            index={index}
            exit={leave}
            scout={{
              card,
              setFlag: (p) =>
                setFlags((prev) => ({ ...prev, [h.way]: p && toGround(h, p, yards) })),
            }}
          />
        ) : (
          <CourseOverview land={land} top={top} />
        )}
      </ConditionsProvider>
      <View
        style={[styles.row, { position: 'absolute', top: Math.max(8, top), left: 5, right: 18 }]}
      >
        <Tap accessibilityLabel="Exit scouting" style={s.center} onPress={leave}>
          <ChevronLeft size={26} color={c.pearl} />
        </Tap>
        <View style={{ flex: 1 }}>
          <Txt variant="label" maxFontSizeMultiplier={1.12} color={c.lightGold}>
            {nine ? 'SCOUT · ' + nine + (index >= 9 ? ' ' + (index - 8) : '') : 'SCOUT'}
          </Txt>
          <Txt variant="heading" maxFontSizeMultiplier={1.15}>
            {course.name}
          </Txt>
        </View>
        <Demo compact />
      </View>
      <View
        style={[
          styles.between,
          {
            borderTopColor: c.stroke,
            borderTopWidth: 1,
            paddingBottom: Math.max(bottom, 12),
            paddingHorizontal: 17,
            paddingTop: 8,
          },
        ]}
      >
        <Tap
          style={[s.center, s.arrow]}
          accessibilityLabel="Previous scouting hole"
          onPress={() => setIndex(index <= 0 ? holes.length - 1 : index - 1)}
        >
          <ChevronLeft size={22} color={c.pearl} />
        </Tap>
        <Tap
          style={{ alignItems: 'center', flex: 1 }}
          accessibilityLabel="Choose scouting hole"
          onPress={() => setSelect(true)}
        >
          <View style={styles.row}>
            <Txt variant={overview ? 'subheading' : 'heading'}>
              {overview ? 'Course overview' : 'Hole ' + (index + 1)}
            </Txt>
            <ChevronDown color={c.gold} size={17} />
          </View>
          {!overview && (
            <>
              <Txt
                variant="caption"
                style={{ textAlign: 'center', fontSize: 12, marginTop: 4 }}
                color={c.secondary}
              >
                Par {scorecard[index]!.par} · {card.tee} · {scorecard[index]!.yards} yd
                {index === 10 && card.short11 ? ' · Short' : ''}
              </Txt>
              <Txt
                variant="caption"
                style={{ fontSize: 11, textAlign: 'center' }}
                color={c.secondary}
              >
                {review === 'scoreOnly'
                  ? 'Course view · Tee under review'
                  : review === 'manualFairway'
                    ? 'Fairway outline incomplete'
                    : 'Est. ' + (feet === 0 ? 'Level' : (feet > 0 ? '+' : '') + feet + ' ft')}
              </Txt>
            </>
          )}
        </Tap>
        <Tap
          style={[s.center, s.arrow]}
          accessibilityLabel="Next scouting hole"
          onPress={() => setIndex((index + 1) % holes.length)}
        >
          <ChevronRight size={22} color={c.pearl} />
        </Tap>
      </View>
      {select && (
        <Sheet title="Scout a hole" close={() => setSelect(false)}>
          <NinePicker
            card={card}
            both
            select={(next, start) => {
              setCard(next);
              setIndex(start);
            }}
          />
          <TeePicker card={card} select={setCard} />
          <Eleventh card={card} select={setCard} />
          <Txt variant="caption" color={c.secondary}>
            Scorecard yards · Tee and flag positions on the map are approximate.
          </Txt>
          <Button
            secondary
            label="Course overview"
            onPress={() => {
              setIndex(-1);
              setSelect(false);
            }}
          />
          {[0, 9]
            .filter((first) => first < holes.length)
            .map((first) => (
              <View key={first} style={styles.group}>
                <Txt variant="strong">{nineLabel(card, first)}</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
                  {holes.slice(first, first + 9).map((item, i) => {
                    const n = first + i;
                    return (
                      <Tap
                        key={item.way}
                        style={[
                          s.center,
                          {
                            width: '30%',
                            paddingVertical: 7,
                            gap: 2,
                            backgroundColor: index === n ? c.gold : c.elevated,
                            borderRadius: 14,
                          },
                        ]}
                        accessibilityLabel={'Scout hole ' + (n + 1)}
                        accessibilityValue={{
                          text:
                            card.tee +
                            ' tees, par ' +
                            scorecard[n]!.par +
                            ', ' +
                            scorecard[n]!.yards +
                            ' yards',
                        }}
                        accessibilityState={{ selected: index === n }}
                        onPress={() => {
                          setIndex(n);
                          setSelect(false);
                        }}
                      >
                        <Txt variant="strong" color={index === n ? c.navy : c.pearl}>
                          {n + 1}
                        </Txt>
                        <Txt variant="caption" color={index === n ? c.navy : c.secondary}>
                          {scorecard[n]!.yards} yd
                        </Txt>
                      </Tap>
                    );
                  })}
                </View>
              </View>
            ))}
          <Txt variant="caption" color={c.secondary}>
            {member
              ? 'Explore freely. Scouting doesn’t change your scorecard.'
              : 'Explore the course without starting a round.'}
          </Txt>
        </Sheet>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  arrow: { borderRadius: 24, backgroundColor: c.elevated },
});

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cards, defaultCard, selectCard, holesFor } from '@/features/play/yardages';
import { TeePicker, Eleventh } from '@/features/play/YardageGuide';
import { courseFor } from '@/features/play/golf';
import { Tap, Txt, Demo, styles } from '@/ui/components';
import { ChevronLeft, ChevronRight, ChevronDown } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { Sheet } from '@/ui/Sheet';
import { Explorer } from './Explorer';
import { mapHoles } from './land';
import { CourseScout } from '../courses/CourseScout';

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/play');
}
export default function Scout() {
  const { preview, hole } = useLocalSearchParams<{ preview?: string; hole?: string }>();
  if (preview !== undefined)
    return <CourseScout siteId={Number(preview)} initialHole={Number(hole)} exit={leave} />;
  return <PublishedScout />;
}

function PublishedScout() {
  const { top, bottom } = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [select, setSelect] = useState(false);
  const params = useLocalSearchParams<{ version?: string; tee?: string; short11?: string }>();
  const [card, setCard] = useState(() => ({
    ...selectCard(cards.find((c) => c.version === params.version) ?? defaultCard, params.tee),
    short11: (!params.version || params.version === defaultCard.version) && params.short11 === '1',
  }));
  const scorecard = holesFor(card);
  const { par, yards } = scorecard[index]!;
  const course = courseFor(card);
  const holes = mapHoles(card);
  const h = holes[index]!;
  const { heightAt } = h.land;
  const feet = Math.round((heightAt(h.pin) - heightAt(h.tee)) / 0.3048);
  return (
    <View style={styles.screen}>
      <Explorer hole={h} top={top} index={index} exit={leave} />
      <View
        style={[styles.row, { position: 'absolute', top: Math.max(8, top), left: 5, right: 18 }]}
      >
        <Tap accessibilityLabel="Exit scouting" style={s.center} onPress={leave}>
          <ChevronLeft size={26} color={c.pearl} />
        </Tap>
        <View style={{ flex: 1 }}>
          <Txt variant="label" maxFontSizeMultiplier={1.12} color={c.lightGold}>
            SCOUT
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
          onPress={() => setIndex((index + holes.length - 1) % holes.length)}
        >
          <ChevronLeft size={22} color={c.pearl} />
        </Tap>
        <Tap
          style={{ alignItems: 'center', flex: 1 }}
          accessibilityLabel="Choose scouting hole"
          onPress={() => setSelect(true)}
        >
          <View style={styles.row}>
            <Txt variant="heading">Hole {index + 1}</Txt>
            <ChevronDown color={c.gold} size={17} />
          </View>
          <Txt
            variant="caption"
            style={{ textAlign: 'center', fontSize: 12, marginTop: 4 }}
            color={c.secondary}
          >
            Par {par} · {card.tee} · {yards} yd{index === 10 && card.short11 ? ' · Short' : ''}
          </Txt>
          <Txt variant="caption" style={{ fontSize: 11, textAlign: 'center' }} color={c.secondary}>
            Est. {feet === 0 ? 'Level' : (feet > 0 ? '+' : '') + feet + ' ft'}
          </Txt>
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
          <TeePicker card={card} select={setCard} />
          <Eleventh card={card} select={setCard} />
          <Txt variant="caption" color={c.secondary}>
            Scorecard yards · Tee and flag positions on the map are approximate.
          </Txt>
          {[0, 9].map((first) => (
            <View key={first} style={styles.group}>
              <Txt variant="strong">{first ? 'Back nine' : 'Front nine'}</Txt>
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
            Explore freely. Scouting doesn’t change your scorecard.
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

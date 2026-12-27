import { openScout } from '../courses/ScoutCourses';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useState } from 'react';
import { useGame } from '@/services/GameProvider';
import { Section, Button, Options, Tap, Txt, styles } from '@/ui/components';
import { MapPin, Globe, ChevronRight } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { CoursePicker } from '../courses/CoursePicker';
import { imageryCredit, mapHoles } from '../terrain/land';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { Sheet } from '@/ui/Sheet';
import {
  cards,
  defaultCard,
  selectCard,
  layout,
  teeLabel,
  nines,
  nineAt,
  runCard,
  type Card,
} from './yardages';
import { NinePicker, TeePicker, YardageGuide } from './YardageGuide';
import { courseFor, courseIndex, relativeLabel, roundLabel, startRound } from './golf';
import { RoundOptions } from './RoundOptions';
import { PlaysLikePreference } from './PlayingConditions';
import { cardSummary } from './scoring';
import { useRoundLaunch } from './useRoundLaunch';

export default function PlayScreen() {
  const { data } = useGame();
  const home = data.profile?.home ?? defaultCard;
  return <RoundSetup key={data.active?.id ?? home.version + home.tee} home={home} />;
}

function TestModePrompt({ close, start }: { close: () => void; start: (test: boolean) => void }) {
  // The GPS action can appear directly under Start round on compact phones.
  // Ignore the second tap of a double tap while the sheet opens.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Sheet title="Test mode?" close={close}>
      <Txt>
        Use GPS on the course for distances and shot tracking. Test mode uses demo shots without
        location and keeps scores out of your stats.
      </Txt>
      <Button disabled={!ready} label="No, use GPS" onPress={() => start(false)} />
      <Button disabled={!ready} label="Yes, test mode" secondary onPress={() => start(true)} />
    </Sheet>
  );
}

export function RoundSetup({ home, virtualStart }: { home: Card; virtualStart?: () => void }) {
  const {
    data: { active },
    virtual,
  } = useGame();
  const { launch, mode, starting, failed } = useRoundLaunch();
  const [tournament, choose] = useState(!!active?.tournament);
  const [prompt, showPrompt] = useState(false);
  const [format, setFormat] = useState<'Front 9' | 'Back 9' | 'Full 18'>('Full 18');
  const [picker, showPicker] = useState(false);
  const { top } = useSafeAreaInsets();
  const { height, width, fontScale } = useWindowDimensions();
  const compact = height < 720;
  const [namedLength, setNamedLength] = useState<'9 holes' | '18 holes'>('18 holes');
  const { fromHome } = useLocalSearchParams<{ fromHome?: string }>();
  const requested = cards.find((candidate) => candidate.version === fromHome);
  const [selection, select] = useState(() => (requested ? selectCard(requested, home.tee) : home));
  const named = nines(selection).length > 0;
  const justNine = selection.version === runCard.version;
  const full = named ? !justNine && namedLength === '18 holes' : format === 'Full 18';
  const count = active?.length ?? (full ? 18 : 9);
  const startHole = active ? (active.startHole ?? 1) : !named && format === 'Back 9' ? 10 : 1;
  const opening = active ? courseIndex(active, active.index) : startHole - 1;
  const frontOnly = count === 9 && startHole === 1;
  // Consume the Home action once, even if this tab was already mounted.
  useFocusEffect(
    useCallback(() => {
      if (!fromHome) return;
      if (!active && requested) select(selectCard(requested, home.tee));
      router.setParams({ fromHome: undefined });
    }, [active, fromHome, home.tee, requested]),
  );
  const [guide, showGuide] = useState(false);
  const card = active?.card ?? (frontOnly ? { ...selection, short11: false } : selection);
  const course = courseFor(active ? active.card : card);
  const scout = (choice: typeof card) =>
    openScout(choice, choice.version === card.version ? opening : 0);
  const { par, yards } = layout(count, card, startHole);
  const portrait = mapHoles(active ? active.card : card)[opening]!;
  const completed = active && cardSummary(active, true);
  function start(testMode: boolean, scoresOnly = false) {
    showPrompt(false);
    const round = startRound(count, new Date().toISOString(), card, startHole);
    if (virtual) {
      void launch({ ...round, testMode: true }, false, virtualStart);
      return;
    }
    if (tournament) round.tournament = true;
    else if (__DEV__ && testMode) round.testMode = true;
    void launch(round, scoresOnly);
  }
  function play() {
    if (virtual && active) virtualStart?.();
    else if (active) void launch();
    else if (!virtual && __DEV__ && !tournament) showPrompt(true);
    else start(false);
  }
  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <View style={{ backgroundColor: c.navy, overflow: 'hidden' }}>
          <CoursePortrait hole={portrait} />
          <LinearGradient
            style={StyleSheet.absoluteFill}
            colors={['#04101BBB', '#04101B40', c.navy]}
          />
          <View
            style={[
              styles.content,
              { paddingTop: virtual ? 12 : Math.max(12, top), gap: space.sm },
            ]}
          >
            <View style={styles.between}>
              <Txt accessibilityRole="header" variant="heading">
                {virtual ? 'Virtual round' : active ? 'Resume play' : 'Play'}
              </Txt>
              {!active?.tournament && !(active && virtual) && (
                <Tap
                  accessibilityLabel="Browse courses"
                  style={styles.row}
                  onPress={() => showPicker(true)}
                >
                  <MapPin color={c.lightGold} size={17} />
                  <Txt variant="strong" color={c.lightGold}>
                    Courses
                  </Txt>
                </Tap>
              )}
            </View>
            <View style={{ height: compact ? 12 : Math.min(112, height * 0.11) }} />
            <Txt variant="hero" style={{ fontSize: width < 360 ? 32 : 40 }}>
              {course.name}
            </Txt>
            <Txt variant="caption">
              {course.location} ·{' '}
              {active
                ? teeLabel(active.card) + ' · ' + roundLabel(active)
                : 'Par ' + par + ' · ' + yards.toLocaleString('en-US') + ' yd'}
            </Txt>
          </View>
        </View>
        <View style={[styles.content, { paddingTop: space.lg, gap: space.md }]}>
          {active && completed ? (
            <View style={styles.group}>
              <Txt variant="heading">Hole {opening + 1}</Txt>
              <Txt color={c.lightGold}>
                {completed.count
                  ? completed.strokes +
                    ' strokes · ' +
                    relativeLabel(completed.relative) +
                    ' through ' +
                    completed.count +
                    (completed.count === 1 ? ' hole' : ' holes')
                  : 'Ready to tee off'}
              </Txt>
            </View>
          ) : named ? (
            <View style={{ gap: space.sm }}>
              {!justNine && (
                <Options
                  options={['9 holes', '18 holes'] as const}
                  selected={namedLength}
                  onSelect={setNamedLength}
                />
              )}
              {count === 9 && (
                <Txt variant="strong">{justNine ? 'Choose a nine' : 'Play 9 holes'}</Txt>
              )}
              <NinePicker card={card} select={select} both={count === 18} />
              {count === 18 && nineAt(card, 0) === nineAt(card, 9) && (
                <Txt variant="caption" color={c.lightGold} accessibilityLiveRegion="polite">
                  Playing the same nine twice won’t count toward your handicap estimate.
                </Txt>
              )}
            </View>
          ) : (
            <Options
              options={['Front 9', 'Back 9', 'Full 18'] as const}
              selected={format}
              onSelect={setFormat}
            />
          )}
          <View style={{ gap: space.xs }}>
            <Section
              title={active ? 'Scorecard' : 'Tees'}
              action="Yardages"
              onPress={() => showGuide(true)}
            />
            {!active && (
              <TeePicker startHole={startHole} count={count} card={card} select={select} />
            )}
            {!active && !frontOnly && card.short11 && (
              <Txt variant="caption" color={c.lightGold}>
                Short Hole 11 · {yards.toLocaleString('en-US')} yd
              </Txt>
            )}
          </View>
          {virtual ? (
            <Txt color={c.secondary}>
              Tap the map to aim. Save each simulated landing and enter your score. This game stays
              on this device, separate from your personal rounds.
            </Txt>
          ) : mode === 'map' ? (
            <Txt variant="caption" color={c.secondary}>
              Original demo layout
            </Txt>
          ) : (
            <View style={{ gap: space.md }}>
              <RoundOptions tournament={tournament} choose={choose} />
              {!tournament && (
                <>
                  <Tap
                    style={styles.between}
                    onPress={() => scout(card)}
                    accessibilityHint="Preview the course without changing your round"
                  >
                    <View style={[styles.row, { flex: 1 }]}>
                      <Globe size={18} color={c.gold} />
                      <Txt variant="strong" style={{ flexShrink: 1 }}>
                        Scout
                      </Txt>
                    </View>
                    <ChevronRight size={16} color={c.gold} />
                  </Tap>
                  <PlaysLikePreference />
                </>
              )}
            </View>
          )}
          <Txt variant="caption" color={c.secondary}>
            {imageryCredit(portrait.land)} · USGS terrain · © OpenStreetMap contributors
          </Txt>
        </View>
      </ScrollView>
      <View
        style={[
          styles.content,
          {
            paddingVertical: space.sm,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: c.stroke,
          },
        ]}
      >
        {!virtual && (mode === 'gps' || tournament || (!__DEV__ && !active)) && (
          <Txt variant="caption" color={c.secondary}>
            GPS uses your location for estimated yardages. Score only skips GPS.
          </Txt>
        )}
        {failed && (
          <Txt accessibilityRole="alert" color={c.danger}>
            Couldn’t save the new round. Check storage and try again.
          </Txt>
        )}
        <View
          style={{
            flexDirection: width < 350 || fontScale > 1.2 ? 'column' : 'row',
            gap: space.sm,
          }}
        >
          {!virtual && (
            <View style={{ flexGrow: 1 }}>
              <Button
                label="Score only"
                disabled={starting}
                secondary
                onPress={() => (active ? void launch(undefined, true) : start(false, true))}
              />
            </View>
          )}
          <View style={{ flexGrow: 1 }}>
            <Button
              disabled={starting}
              label={
                starting
                  ? 'Saving…'
                  : virtual
                    ? active
                      ? 'Resume virtual round'
                      : 'Play virtual round'
                    : active
                      ? 'Resume round'
                      : 'Start round'
              }
              onPress={play}
            />
          </View>
        </View>
      </View>
      {__DEV__ && prompt && !active && (
        <TestModePrompt close={() => showPrompt(false)} start={start} />
      )}
      {picker && (
        <CoursePicker
          card={card}
          close={() => showPicker(false)}
          scoutOnly={!!active && !virtual}
          select={(choice) => {
            showPicker(false);
            if (active && !virtual) scout(choice);
            else if (choice.version !== card.version) select(selectCard(choice, card.tee));
          }}
        />
      )}
      {guide && (
        <Sheet
          title="Course yardages"
          close={() => showGuide(false)}
          footer={<Button label="Done" onPress={() => showGuide(false)} />}
        >
          <YardageGuide
            startHole={startHole}
            card={card}
            count={count}
            select={active?.card ? undefined : select}
          />
        </Sheet>
      )}
    </View>
  );
}

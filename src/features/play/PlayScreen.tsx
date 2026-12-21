import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useState, useRef } from 'react';
import { useGame } from '@/services/GameProvider';
import { Section, Button, Options, Tap, Txt, styles } from '@/ui/components';
import { MapPin, Globe, TableProperties, ChevronRight } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { CoursePicker } from '../courses/CoursePicker';
import { mapHoles } from '../terrain/land';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { Sheet } from '@/ui/Sheet';
import { cards, defaultCard, selectCard, layout, teeLabel, type Card } from './yardages';
import { TeePicker, YardageGuide } from './YardageGuide';
import { courseFor, courseIndex, relativeLabel, roundLabel, startRound } from './golf';
import { PlaysLikePreference } from './PlayingConditions';
import { cardSummary } from './scoring';

export default function PlayScreen() {
  const { data } = useGame();
  const home = data.profile?.home ?? defaultCard;
  return <RoundSetup key={data.active?.id ?? home.version + home.tee} home={home} />;
}

function RoundSetup({ home }: { home: Card }) {
  const {
    data: { active },
    update,
    gpsRound,
    setGpsRound,
  } = useGame();
  const [format, setFormat] = useState<'Front 9' | 'Back 9' | 'Full 18'>('Full 18');
  const [picker, showPicker] = useState(false);
  const { top } = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const compact = height < 720;
  const [prefersGps, chooseGps] = useState(!!active?.card && active.id === gpsRound);
  const canGps = !active || !!active.card;
  const launching = useRef(false);
  useFocusEffect(
    useCallback(() => {
      launching.current = false;
      if (active) chooseGps(!!active.card && active.id === gpsRound);
    }, [active, gpsRound]),
  );
  const count = active?.length ?? (format === 'Full 18' ? 18 : 9);
  const startHole = active ? (active.startHole ?? 1) : format === 'Back 9' ? 10 : 1;
  const opening = active ? courseIndex(active, active.index) : startHole - 1;
  const frontOnly = count === 9 && startHole === 1;
  const { fromHome } = useLocalSearchParams<{ fromHome?: string }>();
  const requested = cards.find((candidate) => candidate.version === fromHome);
  const [selection, select] = useState(() => (requested ? selectCard(requested, home.tee) : home));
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
    router.push({
      pathname: '/scout',
      params: {
        hole: String(choice.version === card.version ? opening : 0),
        version: choice.version,
        tee: choice.tee,
        short11: choice.short11 ? '1' : '0',
      },
    });
  const { par, yards } = layout(count, card, startHole);
  const completed = active && cardSummary(active, true);
  function start(entry: 'play' | 'scores') {
    if (launching.current) return;
    launching.current = true;
    const round = active ?? startRound(count, new Date().toISOString(), card, startHole);
    if (!active) update((d) => (d.active ? d : { ...d, active: round }));
    setGpsRound(entry === 'play' && prefersGps && canGps ? round.id : null);
    router.push(
      entry === 'scores' ? { pathname: '/active-round', params: { entry } } : '/active-round',
    );
  }
  const useGps = canGps && prefersGps;
  const action = active
    ? useGps
      ? 'Resume with GPS'
      : 'Resume round'
    : useGps
      ? 'Start with GPS'
      : 'Start round';
  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <View style={{ backgroundColor: c.navy, overflow: 'hidden' }}>
          <CoursePortrait hole={mapHoles(active ? active.card : card)[opening]!} />
          <LinearGradient
            style={StyleSheet.absoluteFill}
            colors={['#04101BBB', '#04101B40', c.navy]}
          />
          <View style={[styles.content, { paddingTop: Math.max(12, top), gap: space.sm }]}>
            <View style={styles.between}>
              <Txt accessibilityRole="header" variant="heading">
                {active ? 'Resume play' : 'Play'}
              </Txt>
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
          {canGps ? (
            <View style={{ gap: space.sm }}>
              <Options
                options={['3D map', 'GPS'] as const}
                selected={prefersGps ? 'GPS' : '3D map'}
                onSelect={(value) => chooseGps(value === 'GPS')}
              />
              <Txt variant="caption" color={c.secondary}>
                {prefersGps
                  ? 'Uses your location while playing for green distances. Mark shots yourself.'
                  : 'Plan from the tee in 3D or 2D. Tap the flag for green distances.'}
              </Txt>
              <PlaysLikePreference />
            </View>
          ) : (
            <Txt variant="caption" color={c.secondary}>
              Original practice layout · Simulated shots
            </Txt>
          )}
          <View style={[styles.between, { flexWrap: 'wrap' }]}>
            <Tap style={styles.row} onPress={() => start('scores')}>
              <TableProperties size={17} color={c.gold} />
              <Txt variant="strong" color={c.lightGold}>
                Enter scores
              </Txt>
            </Tap>
            <Tap style={styles.row} onPress={() => scout(card)}>
              <Globe size={17} color={c.gold} />
              <Txt variant="strong" color={c.lightGold}>
                Scout in 3D
              </Txt>
            </Tap>
          </View>
          {__DEV__ && canGps && (
            <Tap
              style={[styles.between, { minHeight: 44 }]}
              onPress={() => router.push('/shot-practice')}
            >
              <Txt variant="caption" color={c.secondary} style={{ flex: 1 }}>
                Try shot tracking without GPS
              </Txt>
              <ChevronRight size={16} color={c.gold} />
            </Tap>
          )}
          <Txt variant="caption" color={c.secondary}>
            USDA NAIP · USGS · © OpenStreetMap contributors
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
        <Button label={action} onPress={() => start('play')} />
      </View>
      {picker && (
        <CoursePicker
          card={card}
          close={() => showPicker(false)}
          scoutOnly={!!active}
          select={(choice) => {
            showPicker(false);
            if (active) scout(choice);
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

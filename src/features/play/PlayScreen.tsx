import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useState } from 'react';
import { useGame } from '@/services/GameProvider';
import { Background, Button, Divider, Metric, Options, Tap, Txt, styles } from '@/ui/components';
import { MapPin, Globe, TableProperties } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { CoursePicker } from '../courses/CoursePicker';
import { mapHoles } from '../terrain/land';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { Sheet } from '@/ui/Sheet';
import { cards, defaultCard, selectCard, layout, teeLabel, type Card } from './yardages';
import { TeePicker, YardageGuide } from './YardageGuide';
import { courseFor, relativeLabel, startRound, type Length } from './golf';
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
  } = useGame();
  const [length, setLength] = useState<Length>(18);
  const [picker, showPicker] = useState(false);
  const { top } = useSafeAreaInsets();
  const { height, width, fontScale } = useWindowDimensions();
  const short = height < 730;
  const compact = height < 610;
  const count = active?.length ?? length;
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
  const card = active?.card ?? (count === 9 ? { ...selection, short11: false } : selection);
  const course = courseFor(active ? active.card : card);
  const scout = (choice: typeof card) =>
    router.push({
      pathname: '/scout',
      params: { version: choice.version, tee: choice.tee, short11: choice.short11 ? '1' : '0' },
    });
  const { par, yards } = layout(count, card);
  const completed = active && cardSummary(active, true);
  function start(entry: 'play' | 'scores') {
    if (!active) {
      const round = startRound(count, new Date().toISOString(), card);
      update((d) => (d.active ? d : { ...d, active: round }));
    }
    router.push(
      entry === 'scores' ? { pathname: '/active-round', params: { entry } } : '/active-round',
    );
  }
  return (
    <View style={styles.screen}>
      <Background blend />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <View style={{ backgroundColor: c.navy, overflow: 'hidden' }}>
          <CoursePortrait hole={mapHoles(active ? active.card : card)[active?.index ?? 0]!} />
          <LinearGradient
            style={StyleSheet.absoluteFill}
            colors={['#02101CD1', '#04101D11', '#04101D44', '#07131DEE', c.navy]}
            locations={[0, 0.33, 0.53, 0.88, 1]}
          />
          <View style={{ paddingHorizontal: space.gutter, paddingTop: Math.max(14, top) }}>
            <View style={styles.between}>
              <Txt variant="label" color={c.lightGold}>
                SOLO ROUND
              </Txt>
              <Tap
                style={[
                  styles.row,
                  { backgroundColor: c.overlay, borderRadius: 24, paddingHorizontal: 15 },
                ]}
                accessibilityLabel="Browse courses"
                onPress={() => showPicker(true)}
              >
                <MapPin color={c.pearl} size={16} />
                <Txt variant="caption">Courses</Txt>
              </Tap>
            </View>
            <View
              style={{
                height: compact ? 12 : short ? height * 0.085 : Math.min(height * 0.21, 200),
              }}
            />
            {!compact && (
              <Txt variant="label" color={c.lightGold}>
                {active ? 'ROUND IN PROGRESS' : course.location.toUpperCase()}
              </Txt>
            )}
            <Txt
              accessibilityRole="header"
              variant="hero"
              style={{ fontSize: width < 360 || short ? 32 : 41 }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {course.name}
            </Txt>
          </View>
        </View>
        <View style={[styles.content, { paddingTop: short ? 8 : 16, gap: short ? 9 : 13 }]}>
          <View style={styles.metrics}>
            <Metric
              label={active ? 'Current hole' : 'Holes'}
              value={active ? active.index + 1 : count}
              accent
            />
            <Divider />
            {completed ? (
              <Metric label="Strokes" value={completed.count ? completed.strokes : '—'} />
            ) : (
              <Metric label="Par" value={par} />
            )}
            <Divider />
            {completed ? (
              <Metric
                label="To par"
                value={completed.count ? relativeLabel(completed.relative) : '—'}
              />
            ) : (
              <Metric label="Yards" value={yards.toLocaleString('en-US')} />
            )}
          </View>
          <View style={styles.line} />
          {!active && (
            <View style={{ gap: 10 }}>
              <Options
                options={[9, 18] as const}
                selected={length}
                label={(n) => (n === 9 ? 'Front 9' : 'Full 18')}
                onSelect={setLength}
              />
            </View>
          )}
          <View style={{ gap: 3 }}>
            <View style={styles.between}>
              <Txt variant="subheading" style={{ flexShrink: 1 }}>
                {active ? teeLabel(active.card) : 'Tee selection'}
              </Txt>
              <Tap
                accessibilityLabel="View course yardages"
                style={styles.row}
                onPress={() => showGuide(true)}
              >
                <TableProperties size={16} color={c.lightGold} />
                <Txt color={c.lightGold} variant="caption">
                  Yardages
                </Txt>
              </Tap>
            </View>
            {!active && <TeePicker count={count} card={card} select={select} />}
            {!active && count === 18 && card.short11 && (
              <Txt color={c.lightGold} variant="caption">
                Short Hole 11 · {layout(count, card).holes[10]!.yards} yd
              </Txt>
            )}
            {active && !active.card && (
              <Txt color={c.secondary} variant="caption">
                This round keeps the old practice layout. New rounds use the published tees.
              </Txt>
            )}
          </View>
          <View style={{ gap: 12 }}>
            <Button label={active ? 'Resume round' : 'Start round'} onPress={() => start('play')} />
            <View style={{ flexDirection: fontScale > 1.14 ? 'column' : 'row', gap: 10 }}>
              {(['scores', 'scout'] as const).map((mode) => (
                <Tap
                  key={mode}
                  style={[
                    styles.row,
                    styles.secondary,
                    {
                      borderRadius: 10,
                      justifyContent: 'center',
                      minHeight: 46,
                      flexGrow: 1,
                      paddingHorizontal: 5,
                    },
                  ]}
                  onPress={() => (mode === 'scores' ? start('scores') : scout(card))}
                >
                  {mode === 'scores' ? (
                    <TableProperties color={c.lightGold} size={17} />
                  ) : (
                    <Globe color={c.lightGold} size={17} />
                  )}
                  <Txt variant="strong" style={{ fontSize: 14 }}>
                    {mode === 'scores' ? 'Enter scores' : 'Scout in 3D'}
                  </Txt>
                </Tap>
              ))}
            </View>
          </View>
          <Txt
            variant="caption"
            color={c.secondary}
            style={{ textAlign: 'center', fontSize: 11.5 }}
          >
            {active && !active.card
              ? 'Original demo · Simulated shots'
              : 'GPS estimates · Simulated shots · USDA NAIP'}
          </Txt>
        </View>
      </ScrollView>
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
          <YardageGuide card={card} count={count} select={active?.card ? undefined : select} />
        </Sheet>
      )}
    </View>
  );
}

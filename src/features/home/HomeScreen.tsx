import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { latestLength, roundHistory } from '../play/history';
import { handicapLabel } from '../profile/profile';
import { Golfer } from '../terrain/Golfer';
import { useGame } from '@/services/GameProvider';
import { Background, Divider, Metric, Section, Tap, Txt, styles } from '@/ui/components';
import { ChevronRight } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { RoundList } from '../play/RoundList';
import { stats } from '../stats/metrics';
import { CourseHero } from './CourseHero';
import { EventRow, useSchedule } from '../events/Schedule';
import { isLocalEvent } from '../events/scheduleModel';

export default function HomeScreen() {
  const { data } = useGame();
  const rounds = roundHistory(data.rounds);
  const length = latestLength(rounds);
  const summary = stats(rounds, length);
  const handicap = data.profile?.handicap;
  const { upcoming } = useSchedule();
  const events = upcoming.filter(isLocalEvent);
  return (
    <View style={styles.screen}>
      <Background blend />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <CourseHero />
        <View style={[styles.content, { gap: 0, paddingTop: 6 }]}>
          <Tap
            accessibilityLabel="View stats"
            style={styles.between}
            onPress={() => router.navigate('/stats')}
          >
            <Txt variant="heading" style={{ flexShrink: 1 }}>
              My game
            </Txt>
            <View style={styles.row}>
              <Txt variant="caption" color={c.gold}>
                {summary ? length + ' holes' : 'Stats'}
              </Txt>
              <ChevronRight size={17} color={c.gold} />
            </View>
          </Tap>
          <View style={[styles.metrics, { paddingBottom: 15, paddingTop: 3 }]}>
            {handicap === undefined ? (
              <Metric
                label={summary?.scores.length === 1 ? 'Round' : 'Rounds'}
                value={summary?.scores.length ?? 0}
                accent
              />
            ) : (
              <Metric label="Handicap" value={handicapLabel(handicap)} accent />
            )}
            <Divider />
            <Metric label="Avg score" value={summary?.average ?? '–'} />
            <Divider />
            <Metric label="Best" value={summary?.best ?? '–'} />
          </View>
          {(!data.profile || !data.bag) && (
            <Tap
              accessibilityLabel={data.profile ? 'Set up my bag' : 'Set up profile'}
              onPress={() => router.push(data.profile ? '/bag' : '/edit-profile')}
              style={[styles.row, styles.panel, { marginBottom: 10, padding: 12 }]}
            >
              <Golfer size={54} />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="strong" color={c.lightGold}>
                  {data.profile ? 'Set up my bag' : 'Set up profile'}
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  {data.profile
                    ? 'Use your carry distances to plan shots.'
                    : 'Save your name, home course and tees.'}
                </Txt>
              </View>
              <ChevronRight size={18} color={c.gold} />
            </Tap>
          )}
          <View style={styles.line} />
          <Section title="Recent rounds" action="See all" onPress={() => router.push('/history')} />
          {rounds.length ? (
            <RoundList rounds={rounds.slice(0, 2)} />
          ) : (
            <Txt color={c.secondary} style={{ paddingBottom: 12 }}>
              {data.active
                ? 'Finish your round to see the scorecard here.'
                : 'Your scorecards will appear here after you finish a round.'}
            </Txt>
          )}
          {events.length > 0 && (
            <>
              <View style={[styles.line, { marginTop: 6 }]} />
              <Section
                title="Upcoming"
                action="Events"
                onPress={() => router.navigate('/events')}
              />
              {events.slice(0, 2).map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

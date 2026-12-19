import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Background, Demo, Divider, Metric, Section, Tap, Txt, styles } from '@/ui/components';
import { ChevronRight } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { RoundList } from '../play/RoundList';
import { stats } from '../stats/metrics';
import { CourseHero } from './CourseHero';
import { EventRow, useSchedule } from '../events/Schedule';

export default function HomeScreen() {
  const { rounds } = useGame();
  const summary = stats(rounds, 18);
  const { upcoming } = useSchedule();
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
            <View style={styles.row}>
              <Txt variant="heading">My game</Txt>
              <Demo compact />
            </View>
            <ChevronRight size={17} color={c.secondary} />
          </Tap>
          <View style={[styles.metrics, { paddingBottom: 15, paddingTop: 3 }]}>
            <Metric label="Handicap" value={golfer.estimatedHandicap.toFixed(1)} accent />
            <Divider />
            <Metric label="Avg score" value={summary?.average ?? '–'} />
            <Divider />
            <Metric label="Best" value={summary?.best ?? '–'} />
          </View>
          <View style={styles.line} />
          <Section title="Recent rounds" action="See all" onPress={() => router.push('/history')} />
          <RoundList rounds={rounds.slice(0, 2)} />
          <View style={[styles.line, { marginTop: 6 }]} />
          <Section title="Upcoming" action="Events" onPress={() => router.navigate('/events')} />
          {upcoming.slice(0, 2).map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

import { GolferStyle } from '@/features/terrain/Golfer';
import { router } from 'expo-router';
import { Bell, ChevronRight } from '@/ui/icons';
import { useGame } from '@/services/GameProvider';
import { View } from 'react-native';
import { golfer } from '@/data/mock';
import { ClubRow } from '@/features/stats/ClubRow';
import { course } from '@/features/play/golf';
import { Section, Panel, Screen, Txt, styles, Tap } from '@/ui/components';
import { colors as c } from '@/ui/theme';

export default function Profile() {
  const { data } = useGame();
  return (
    <Screen back title={golfer.name} subtitle="Golfer profile">
      <Tap
        accessibilityLabel="Event notifications"
        style={styles.row}
        onPress={() => router.push('/notifications')}
      >
        <Bell size={20} color={c.gold} />
        <Txt variant="strong" style={{ flex: 1 }}>
          Notifications
        </Txt>
        {!data.seenEvents && (
          <Txt variant="caption" color={c.gold}>
            New
          </Txt>
        )}
        <ChevronRight size={18} color={c.secondary} />
      </Tap>
      <Panel>
        <Txt variant="label" color={c.gold}>
          ESTIMATED HANDICAP
        </Txt>
        <Txt variant="number">{golfer.estimatedHandicap.toFixed(1)}</Txt>
        <Txt variant="caption" color={c.secondary}>
          Your demo handicap stays fixed as you play.
        </Txt>
        <View style={styles.line} />
        <Txt variant="strong">{course.fullName}</Txt>
        <Txt variant="caption" color={c.secondary}>
          Home course · {course.location}
        </Txt>
      </Panel>
      <Panel>
        <GolferStyle />
      </Panel>
      <Section title="My bag" action="Edit bag" onPress={() => router.push('/bag')} />
      <Panel style={{ gap: 20 }}>
        {(data.bag ?? golfer.clubs).map((club) => (
          <ClubRow key={club.name} {...club} />
        ))}
      </Panel>
      <Txt variant="caption" color={c.secondary}>
        {data.bag ? 'Your carry estimates in yards.' : 'Demo carry distances in yards.'}
      </Txt>
    </Screen>
  );
}

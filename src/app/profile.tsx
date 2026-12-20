import { GolferStyle } from '@/features/terrain/Golfer';
import { router } from 'expo-router';
import { Bell, ChevronRight } from '@/ui/icons';
import { useGame } from '@/services/GameProvider';
import { View } from 'react-native';
import { handicapLabel } from '@/features/profile/profile';
import { ClubRow } from '@/features/stats/ClubRow';
import { courseFor } from '@/features/play/golf';
import { Button, Section, Panel, Screen, Txt, styles, Tap } from '@/ui/components';
import { colors as c } from '@/ui/theme';

export default function Profile() {
  const { data } = useGame();
  const { profile } = data;
  const course = courseFor(profile?.home);
  return (
    <Screen back title={profile?.name ?? 'My profile'} subtitle="On this device" demo={false}>
      <Panel>
        {profile ? (
          <>
            <Txt variant="label" color={c.gold}>
              HOME COURSE
            </Txt>
            <Txt variant="heading">{course.name}</Txt>
            <Txt variant="caption" color={c.secondary}>
              {course.location} · {profile.home.tee} tees
            </Txt>
            <View style={styles.line} />
            <View style={styles.between}>
              <Txt variant="caption" style={{ flex: 1 }}>
                Handicap · Self-reported
              </Txt>
              <Txt variant="strong" color={c.lightGold}>
                {profile.handicap === undefined ? 'Not set' : handicapLabel(profile.handicap)}
              </Txt>
            </View>
          </>
        ) : (
          <Txt>Choose a home course and your usual tees to get ready for your next round.</Txt>
        )}
        <Button
          label={profile ? 'Edit profile' : 'Set up profile'}
          secondary={!!profile}
          onPress={() => router.push('/edit-profile')}
        />
      </Panel>
      <Panel>
        <GolferStyle />
      </Panel>
      <Section title="My bag" action="Edit bag" onPress={() => router.push('/bag')} />
      {data.bag && (
        <Panel style={{ gap: 20 }}>
          {data.bag.map((club) => (
            <ClubRow key={club.name} {...club} />
          ))}
        </Panel>
      )}
      <Txt variant="caption" color={c.secondary}>
        {data.bag
          ? 'Your carry estimates in yards.'
          : 'Start with 14 clubs. Swap any club and enter your own carry distances.'}
      </Txt>
      <View style={styles.line} />
      <Tap
        accessibilityLabel="Event notifications"
        style={styles.row}
        onPress={() => router.push('/notifications')}
      >
        <Bell size={20} color={c.gold} />
        <Txt variant="strong" style={{ flex: 1 }}>
          Demo notifications
        </Txt>
        {!data.seenEvents && (
          <Txt variant="caption" color={c.gold}>
            New
          </Txt>
        )}
        <ChevronRight size={18} color={c.secondary} />
      </Tap>
    </Screen>
  );
}

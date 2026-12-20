import { GolferStyle } from '@/features/terrain/Golfer';
import { router } from 'expo-router';
import { Bell, ChevronRight } from '@/ui/icons';
import { useGame } from '@/services/GameProvider';
import { View } from 'react-native';
import { handicapLabel } from '@/features/profile/profile';
import { ClubDistances } from '@/features/stats/ClubRow';
import { CoursePortrait } from '@/features/terrain/OverheadPhoto';
import { mapHoles } from '@/features/terrain/land';
import { courseFor } from '@/features/play/golf';
import { Button, Section, Screen, Txt, styles, Tap } from '@/ui/components';
import { colors as c, space, radius } from '@/ui/theme';

export default function Profile() {
  const { data } = useGame();
  const { profile } = data;
  const course = courseFor(profile?.home);
  return (
    <Screen
      back
      title={profile?.name ?? 'My profile'}
      compactTitle="My profile"
      subtitle="Saved on this device"
      demo={false}
    >
      {profile ? (
        <View style={styles.group}>
          <Section
            title="Home course"
            action="Edit profile"
            onPress={() => router.push('/edit-profile')}
          />
          <View style={[styles.row, { gap: space.md }]}>
            <View style={{ width: 76, height: 66, overflow: 'hidden', borderRadius: radius.small }}>
              <CoursePortrait thumbnail hole={mapHoles(profile.home)[0]!} />
            </View>
            <View style={{ flex: 1, gap: space.xs }}>
              <Txt variant="strong">{course.name}</Txt>
              <Txt variant="caption" color={c.secondary}>
                {course.location} · {profile.home.tee} tees
              </Txt>
            </View>
          </View>
          <View style={styles.between}>
            <Txt variant="caption" color={c.secondary} style={{ flex: 1 }}>
              Handicap · Self-reported
            </Txt>
            <Txt variant="strong" color={c.lightGold}>
              {profile.handicap === undefined ? 'Not set' : handicapLabel(profile.handicap)}
            </Txt>
          </View>
        </View>
      ) : (
        <View style={styles.group}>
          <Txt>Save your name, home course and usual tees for your next round.</Txt>
          <Button label="Set up profile" onPress={() => router.push('/edit-profile')} />
        </View>
      )}
      <View style={styles.line} />
      <Tap style={styles.between} onPress={() => router.push('/friends')}>
        <Txt variant="strong" style={{ flex: 1 }}>
          Friends
        </Txt>
        <ChevronRight size={18} color={c.lightGold} />
      </Tap>
      <GolferStyle />
      <View style={styles.line} />
      <View style={styles.group}>
        <Section title="My bag" action="Edit bag" onPress={() => router.push('/bag')} />
        <Txt variant="caption" color={c.secondary}>
          {data.bag
            ? `${data.bag.length} ${data.bag.length === 1 ? 'club' : 'clubs'} · Your carry estimates in yards`
            : 'Start with 14 clubs. Swap any club and enter your own carry distances.'}
        </Txt>
        {data.bag && <ClubDistances clubs={data.bag} />}
      </View>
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

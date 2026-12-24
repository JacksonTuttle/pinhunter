import { ProfilePhoto } from '@/features/profile/ProfilePhoto';
import { GolferStyle } from '@/features/terrain/Golfer';
import { router } from 'expo-router';
import { gpsTestEnabled } from '@/features/profile/gpsTestEnabled';
import { Bell, ChevronRight, LocateFixed } from '@/ui/icons';
import { useGame } from '@/services/GameProvider';
import { View } from 'react-native';
import { handicapLabel } from '@/features/profile/profile';
import { HandicapRow } from '@/features/stats/HandicapRow';
import { ClubDistances } from '@/features/stats/ClubRow';
import { sharedLogin } from '@/services/accounts';
import { onboardingPreviewEnabled } from '@/features/account/onboardingPreviewEnabled';
import { AccountRow } from '@/features/account/AccountRow';
import { useAccount } from '@/features/account/AccountProvider';
import { canTestAccounts, useFriends } from '@/features/friends/FriendsProvider';
import { Button, Section, Screen, Txt, styles, Tap } from '@/ui/components';
import { colors as c } from '@/ui/theme';

export default function Profile() {
  const { data } = useGame();
  const { profile } = data;
  const { member } = useAccount();
  const { account } = useFriends();
  const signIn = canTestAccounts() && !account;
  return (
    <Screen
      back
      title={profile?.name ?? 'My profile'}
      compactTitle="My profile"
      subtitle={member ? 'My game' : 'Saved on this device'}
      demo={false}
    >
      <ProfilePhoto name={profile?.name ?? account?.member.name} prefix={member?.prefix ?? ''} />
      <AccountRow />
      {profile ? (
        <View style={styles.group}>
          <Section
            title="My details"
            action="Edit profile"
            onPress={() => router.push('/edit-profile')}
          />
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
          <Txt>Save your display name and optional handicap. You can play without an account.</Txt>
          <Button label="Set up profile" onPress={() => router.push('/edit-profile')} />
        </View>
      )}
      <View style={styles.group}>
        <Section title="On this device" />
        <Tap style={styles.between} onPress={() => router.push('/round-backups')}>
          <Txt variant="strong">Round backups</Txt>
          <ChevronRight size={18} color={c.secondary} />
        </Tap>
        <Tap style={styles.between} onPress={() => router.push('/course-corrections')}>
          <Txt variant="strong" style={{ flex: 1 }}>
            Course corrections
          </Txt>
          {!!data.courseNotes?.length && <Txt color={c.secondary}>{data.courseNotes.length}</Txt>}
          <ChevronRight size={18} color={c.secondary} />
        </Tap>
      </View>
      {onboardingPreviewEnabled && (
        <Tap
          accessibilityLabel="Preview onboarding"
          accessibilityHint="Try the first launch without changing your game."
          style={styles.between}
          onPress={() => router.navigate('/onboarding-preview')}
        >
          <View style={{ flex: 1 }}>
            <Txt variant="strong">Preview onboarding</Txt>
            <Txt variant="caption" color={c.secondary}>
              See the first launch without changing your game.
            </Txt>
          </View>
          <ChevronRight size={18} color={c.lightGold} />
        </Tap>
      )}
      {gpsTestEnabled && (
        <Tap
          accessibilityLabel="GPS Test"
          accessibilityHint="Measure a shot anywhere without starting a round."
          style={styles.row}
          onPress={() => router.push('/gps-test')}
        >
          <LocateFixed size={20} color={c.gold} />
          <View style={{ flex: 1 }}>
            <Txt variant="strong">GPS Test</Txt>
            <Txt variant="caption" color={c.secondary}>
              Measure a shot anywhere
            </Txt>
          </View>
          <ChevronRight size={18} color={c.lightGold} />
        </Tap>
      )}
      <Tap
        accessibilityLabel="Help and privacy"
        style={styles.between}
        onPress={() => router.push('/help')}
      >
        <Txt variant="strong" style={{ flex: 1 }}>
          Help and privacy
        </Txt>
        <ChevronRight size={18} color={c.secondary} />
      </Tap>
      <HandicapRow />
      <View style={styles.line} />
      {(__DEV__ || sharedLogin) && (
        <Tap style={styles.between} onPress={() => router.push('/friends')}>
          <View style={{ flex: 1 }}>
            <Txt variant="strong">{signIn ? 'Friends · Sign in' : 'Friends'}</Txt>
            <Txt variant="caption" color={c.secondary}>
              {sharedLogin
                ? account?.member.handle
                  ? '@' + account.member.handle
                  : 'Connect by username'
                : account
                  ? 'Signed in for testing'
                  : signIn
                    ? 'Email and password · Test accounts only'
                    : 'Account sign-in is in testing'}
            </Txt>
          </View>
          <ChevronRight size={18} color={c.lightGold} />
        </Tap>
      )}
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
      {__DEV__ && (
        <>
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
        </>
      )}
    </Screen>
  );
}

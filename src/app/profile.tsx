import { useState } from 'react';
import { ProfilePhoto } from '@/features/profile/ProfilePhoto';
import { GolferStyle } from '@/features/terrain/Golfer';
import { Redirect, router } from 'expo-router';
import { gpsTestEnabled } from '@/features/profile/gpsTestEnabled';
import { Bell, ChevronRight, LocateFixed, ChevronDown, ChevronUp } from '@/ui/icons';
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
  const { data, profile, anonymous } = useGame();
  const [expanded, expand] = useState(false);
  const carries = data.bag?.filter((club) => club.yards !== null).length ?? 0;
  const { member, signedOut } = useAccount();
  const { account } = useFriends();
  const signIn = canTestAccounts() && !account;
  if (!member && signedOut) return <Redirect href="/welcome" />;
  return (
    <Screen
      back
      title={anonymous ? 'Guest' : (profile?.name ?? 'My profile')}
      compactTitle="My profile"
      subtitle={anonymous ? undefined : (member?.email ?? 'Saved on this device')}
      demo={false}
    >
      {!anonymous && (
        <ProfilePhoto name={profile?.name ?? account?.member.name} prefix={member?.prefix ?? ''} />
      )}
      <AccountRow />
      {anonymous ? null : profile ? (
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
      <HandicapRow />
      <View style={styles.line} />
      <View style={styles.group}>
        <Section title="My bag" action="Edit bag" onPress={() => router.push('/bag')} />
        {data.bag ? (
          <>
            <Tap
              style={styles.between}
              onPress={() => expand(!expanded)}
              accessibilityState={{ expanded }}
              accessibilityLabel="View clubs and carry distances"
            >
              <View style={{ flex: 1 }}>
                <Txt variant="strong">
                  {data.bag.length} {data.bag.length === 1 ? 'club' : 'clubs'}
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  {carries === 0
                    ? 'Add carries for club suggestions'
                    : carries + ' with carry distances'}
                </Txt>
              </View>
              {expanded ? (
                <ChevronUp size={18} color={c.gold} />
              ) : (
                <ChevronDown size={18} color={c.gold} />
              )}
            </Tap>
            {expanded && <ClubDistances clubs={data.bag} />}
          </>
        ) : (
          <Txt variant="caption" color={c.secondary}>
            Your starter bag has 14 clubs. Add carries for club suggestions.
          </Txt>
        )}
      </View>
      <GolferStyle />
      <View style={styles.line} />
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
      {(onboardingPreviewEnabled || gpsTestEnabled) && <Section title="Testing" />}
      {gpsTestEnabled && onboardingPreviewEnabled && (
        <Tap
          accessibilityLabel="Virtual round"
          style={styles.between}
          onPress={() => router.push('/virtual-round')}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="strong">Virtual round</Txt>
            <Txt variant="caption" color={c.secondary}>
              Play from home. Separate scores, no location needed.
            </Txt>
          </View>
          <ChevronRight size={18} color={c.lightGold} />
        </Tap>
      )}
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

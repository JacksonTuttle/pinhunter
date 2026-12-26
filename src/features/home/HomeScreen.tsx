import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { latestLength, roundHistory } from '../play/history';
import { useHandicap } from '../stats/HandicapRow';
import { handicapLabel } from '../profile/profile';
import { Golfer } from '../terrain/Golfer';
import { useGame } from '@/services/GameProvider';
import { Section, Tap, Txt, styles } from '@/ui/components';
import { useCompactHeader } from '@/ui/useCompactHeader';
import { ChevronRight } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { RoundList } from '../play/RoundList';
import { stats } from '../stats/metrics';
import { RoundFigures } from '../stats/RoundFigures';
import { CourseHero, HomeBar } from './CourseHero';
import { EventRow, useSchedule } from '../events/Schedule';
import { isLocalEvent } from '../events/scheduleModel';
import { FirstRoundGuide } from '../account/FirstRoundGuide';
import { GuestTransferHint } from '../account/GuestTransferHint';
import { useAccount } from '../account/AccountProvider';
import { useSync } from '../account/SyncProvider';
import { useFriends } from '../friends/FriendsProvider';

export default function HomeScreen() {
  const { data, profile, anonymous } = useGame();
  const setupProfile = !profile && !anonymous;
  const { member } = useAccount();
  const { status, label } = useSync();
  const { links } = useFriends();
  const playing = links.filter((link) => link.playing);
  const incoming = links.filter((link) => link.kind === 'incoming').length;
  const header = useCompactHeader();
  const rounds = roundHistory(data.rounds);
  const length = latestLength(rounds);
  const summary = stats(rounds, length);
  const estimate = useHandicap()?.value;
  const handicap = estimate ?? data.profile?.handicap;
  const { upcoming } = useSchedule();
  const events = upcoming.filter(isLocalEvent);
  return (
    <View style={styles.screen}>
      <ScrollView
        onScroll={header.onScroll}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: space.xxl }}
      >
        <CourseHero />
        <View style={[styles.content, { gap: space.lg, paddingTop: space.md }]}>
          {member &&
            !data.active &&
            ['verify', 'conflict', 'offline', 'error', 'full'].includes(status) && (
              <Tap style={styles.between} onPress={() => router.push('/account')}>
                <Txt style={{ flex: 1 }} color={c.lightGold}>
                  {label}
                </Txt>
                <ChevronRight size={18} color={c.gold} />
              </Tap>
            )}
          {member?.verified && !data.active && status === 'done' && !rounds.length && (
            <GuestTransferHint />
          )}
          {(summary || handicap !== undefined) && (
            <View style={{ gap: space.sm }}>
              <Tap
                accessibilityLabel="View stats"
                style={styles.between}
                onPress={() => router.navigate('/stats')}
              >
                <Txt variant="heading" style={{ flexShrink: 1 }}>
                  {summary?.scores.length === 1 ? 'Last round' : 'My game'}
                </Txt>
                <View style={styles.row}>
                  <Txt variant="caption" color={c.gold}>
                    {summary ? length + ' holes' : 'Stats'}
                  </Txt>
                  <ChevronRight size={17} color={c.gold} />
                </View>
              </Tap>
              {summary && <RoundFigures home latest={rounds[0]!} summary={summary} />}
              {handicap !== undefined && (
                <Txt variant="caption" color={c.secondary}>
                  {estimate === undefined
                    ? 'Handicap ' + handicapLabel(handicap) + ' · Self-reported'
                    : 'Estimated handicap ' + handicapLabel(estimate)}
                </Txt>
              )}
            </View>
          )}
          {!!(playing.length || incoming) && (
            <View>
              <Section title="Friends" action="View" onPress={() => router.push('/friends')} />
              {playing.map((friend) => (
                <Txt key={friend.id} color={c.mint}>
                  {friend.name} · Playing now
                </Txt>
              ))}
              {!!incoming && (
                <Txt color={c.lightGold}>
                  {incoming} friend {incoming === 1 ? 'request' : 'requests'}
                </Txt>
              )}
            </View>
          )}
          {rounds.length > 0 && (
            <View>
              <Section
                title="Recent rounds"
                action="See all"
                onPress={() => router.push('/history')}
              />
              <RoundList rounds={rounds.slice(0, 2)} />
            </View>
          )}
          {!data.active && (setupProfile || !data.bag) && (
            <Tap
              accessibilityLabel={!setupProfile ? 'Set up my bag' : 'Set up profile'}
              onPress={() => router.push(!setupProfile ? '/bag' : '/edit-profile')}
              style={[styles.row, { gap: space.md, paddingVertical: space.sm }]}
            >
              <Golfer size={54} />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="strong" color={c.lightGold}>
                  {!setupProfile ? 'Set up my bag' : 'Set up profile'}
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  {!setupProfile
                    ? 'Use your carry distances to plan shots.'
                    : 'Save your name and optional handicap.'}
                </Txt>
              </View>
              <ChevronRight size={18} color={c.gold} />
            </Tap>
          )}
          {!data.active && !data.rounds.length && <FirstRoundGuide />}
          {!rounds.length && !!data.rounds.length && (
            <View>
              <View style={styles.line} />
              <Section
                title="Round history"
                action="See all"
                onPress={() => router.push('/history')}
              />
              <Txt variant="caption" color={c.secondary}>
                Your saved cards are available in History. Finish a personal round to see your
                stats.
              </Txt>
            </View>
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
      <HomeBar compact={header.compact} />
    </View>
  );
}

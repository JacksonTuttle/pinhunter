import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Button, Options, Screen, Section, Tap, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { ChevronRight } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { courseFor, dateLabel, type Length, type Round } from '../play/golf';
import {
  hasTrend,
  latestLength,
  periods,
  roundHistory,
  roundSelection,
  type Period,
} from '../play/history';
import { handicapLabel } from '../profile/profile';
import { HandicapRow } from './HandicapRow';
import { useRoundLaunch } from '../play/useRoundLaunch';
import { RoundList } from '../play/RoundList';
import { ClubDistances } from './ClubRow';
import { RoundFigures } from './RoundFigures';
import { ScoreTrend } from './ScoreTrend';
import { ShortGameTotals } from '../play/ShortGameFields';
import { MissChart } from './MissChart';
import { stats, breakdown } from './metrics';

const labels = ['Birdie or better', 'Par', 'Bogey', 'Double or worse'];
const palette = [c.mint, c.blue, c.gold, '#AD9CD9'];

export default function StatsScreen() {
  const { data } = useGame();
  const rounds = useMemo(() => roundHistory(data.rounds), [data.rounds]);
  return <Results key={rounds[0]?.id ?? data.rounds[0]?.id} rounds={rounds} demo={false} />;
}

export function DemoStats() {
  return <Results rounds={roundHistory([], 'Demo')} demo />;
}

function Results({ rounds, demo }: { rounds: Round[]; demo: boolean }) {
  const { data } = useGame();
  const { launch, resumeLabel } = useRoundLaunch();
  const tests = useMemo(
    () => (demo ? [] : data.rounds.filter((r) => r.testMode && !r.practice)),
    [data.rounds, demo],
  );
  const [length, setLength] = useState<Length>(latestLength(rounds.length ? rounds : tests));
  const [period, setPeriod] = useState<Period>('All');
  const [metric, setMetric] = useState<'strokes' | 'putts'>('strokes');
  const [showShots, setShowShots] = useState(false);
  const group = useMemo(() => roundSelection(rounds, length, period), [rounds, length, period]);
  const latest = group[0];
  const trend = hasTrend(group);
  const single = group.length === 1;
  const { width, fontScale } = useWindowDimensions();
  const narrow = width / fontScale < 365;
  const summary = stats(group, length);
  const {
    buckets,
    fairway,
    gir,
    patterns,
    demoPatterns,
    extraGps,
    clubCounts,
    gpsClubs,
    gpsEstimates,
  } = useMemo(
    () => breakdown([...group, ...roundSelection(tests, length, period)]),
    [group, tests, length, period],
  );
  const bag = demo ? golfer.clubs : data.bag;
  const handicap = data.profile?.handicap;
  const history = () =>
    router.push({
      pathname: '/history',
      params: {
        ...(demo ? { demo: '1' } : {}),
        length: String(length),
        period: group.length > 1 ? period : 'All',
      },
    });
  const alternate = length === 9 ? 18 : 9;
  const alternateAvailable = rounds.some((r) => r.scores.length === alternate);
  const scope = period === 'All' || group.length < 2 ? '' : ' · ' + period;
  return (
    <Screen
      title={demo ? 'Demo stats' : 'Stats'}
      compactTitle={`Stats · ${length} holes${scope}`}
      demo={demo}
      back={demo}
    >
      <View style={{ gap: space.sm }}>
        <Options
          options={[18, 9] as const}
          label={(n) => n + ' holes'}
          selected={length}
          onSelect={setLength}
        />
        {group.length > 1 && <Options options={periods} selected={period} onSelect={setPeriod} />}
        {(latest || demo) && (
          <View style={[styles.between, { flexWrap: 'wrap' }]}>
            <Txt variant="caption" color={c.secondary} style={{ flexGrow: 1, maxWidth: '100%' }}>
              {demo ? golfer.name + ' (sample) · ' : data.profile ? data.profile.name + ' · ' : ''}
              {group.length} {single ? 'round' : 'rounds'}
            </Txt>
            {single && latest && (
              <Txt variant="caption" color={c.secondary}>
                {dateLabel(latest.date)}
              </Txt>
            )}
          </View>
        )}
        {single && latest && (
          <Tap
            style={styles.between}
            accessibilityLabel={'Open scorecard for ' + courseFor(latest.card).name}
            onPress={() => router.push({ pathname: '/scorecard', params: { id: latest.id } })}
          >
            <Txt variant="heading" style={{ flex: 1 }}>
              {courseFor(latest.card).name}
            </Txt>
            <ChevronRight color={c.gold} size={18} />
          </Tap>
        )}
        {summary && latest && <RoundFigures latest={latest} summary={summary} />}
      </View>
      {!summary && (
        <View style={[styles.group, { paddingVertical: space.sm }]}>
          <Txt variant="heading">
            No {length}-hole {tests.length ? 'personal ' : ''}rounds yet
          </Txt>
          <Txt color={c.secondary}>
            {alternateAvailable
              ? `Your ${alternate}-hole scores are tracked separately.`
              : tests.length
                ? 'Test scores stay in History and don’t affect your stats or handicap.'
                : 'Finish a round to see your score, putts and accuracy here.'}
          </Txt>
          <Button
            label={
              alternateAvailable
                ? `Show ${alternate}-hole rounds`
                : data.active
                  ? resumeLabel
                  : 'Go to Play'
            }
            onPress={() =>
              alternateAvailable
                ? setLength(alternate)
                : data.active
                  ? launch()
                  : router.navigate('/play')
            }
          />
        </View>
      )}
      {!demo && <HandicapRow />}
      {summary && (
        <>
          <View style={styles.line} />
          {trend && (
            <View style={{ gap: space.sm }}>
              <View style={styles.between}>
                <Txt variant="heading" style={{ flex: 1 }}>
                  {metric === 'strokes' ? 'Scoring trend' : 'Putting trend'}
                </Txt>
                <Tap
                  haptic
                  style={{ justifyContent: 'center' }}
                  onPress={() => setMetric((m) => (m === 'strokes' ? 'putts' : 'strokes'))}
                >
                  <Txt variant="caption" color={c.gold}>
                    {metric === 'strokes' ? 'Show putts' : 'Show strokes'}
                  </Txt>
                </Tap>
              </View>
              <ScoreTrend key={length + period} group={group} metric={metric} />
            </View>
          )}
          <View style={styles.group}>
            <View style={[styles.between, { flexWrap: 'wrap' }]}>
              <Txt accessibilityRole="header" variant="heading">
                Scoring mix
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                {length * group.length} holes
              </Txt>
            </View>
            <View
              style={{
                flexDirection: 'row',
                height: 11,
                borderRadius: 8,
                overflow: 'hidden',
                gap: 2,
              }}
            >
              {buckets.map((n, i) =>
                n ? <View key={i} style={{ flex: n, backgroundColor: palette[i] }} /> : null,
              )}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 11 }}>
              {labels.map((label, i) => (
                <View
                  key={label}
                  accessible
                  accessibilityLabel={label + ', ' + buckets[i]}
                  style={[
                    styles.row,
                    {
                      width: narrow ? '100%' : '50%',
                      paddingRight: narrow ? 0 : space.sm,
                      gap: space.sm,
                    },
                  ]}
                >
                  <View
                    style={{ width: 8, height: 8, borderRadius: 5, backgroundColor: palette[i] }}
                  />
                  <Txt variant="caption" color={c.secondary} style={{ flex: 1 }}>
                    {label}
                  </Txt>
                  <Txt variant="caption">{buckets[i]}</Txt>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.line} />
          <View style={styles.group}>
            <Txt accessibilityRole="header" variant="heading">
              Accuracy
            </Txt>
            {[fairway, gir].map((item, i) => (
              <View key={i} style={[styles.between, { flexWrap: 'wrap' }]}>
                <Txt style={{ flexGrow: 1, maxWidth: '100%' }}>
                  {i ? 'Greens in regulation' : 'Fairways hit'}
                </Txt>
                <Txt variant="caption" color={item.count ? c.mint : c.secondary}>
                  {item.percent === null
                    ? 'No entries'
                    : item.percent + '% · ' + item.count + ' logged'}
                </Txt>
              </View>
            ))}
            {gpsEstimates > 0 && (
              <Txt variant="caption" color={c.secondary}>
                Includes {gpsEstimates} GPS {gpsEstimates === 1 ? 'estimate' : 'estimates'} awaiting
                review.
              </Txt>
            )}
          </View>
        </>
      )}
      {(summary || demoPatterns.fairway.count > 0 || demoPatterns.gir.count > 0) && (
        <MissChart
          key={length + period}
          patterns={patterns}
          simulated={demoPatterns}
          extraGps={extraGps}
          sample={demo}
          tracked={clubCounts.size > 0 || gpsClubs.size > 0}
        />
      )}
      {summary && <ShortGameTotals scores={group.flatMap((round) => round.scores)} />}
      <View>
        <Section title="Scorecards" action="History" onPress={history} />
        {group.length > 1 && <RoundList rounds={group.slice(0, 3)} />}
        {!demo && (
          <Tap style={styles.between} onPress={() => router.push('/demo-stats')}>
            <Txt variant="strong" color={c.gold} style={{ flex: 1 }}>
              View demo stats
            </Txt>
            <ChevronRight size={17} color={c.gold} />
          </Tap>
        )}
      </View>
      <View style={styles.line} />
      <View style={styles.group}>
        {demo ? (
          <Txt variant="heading">Demo bag</Txt>
        ) : (
          <Section title="My bag" action="Edit bag" onPress={() => router.push('/bag')} />
        )}
        <Txt variant="caption" color={c.secondary}>
          {demo
            ? 'Demo carry distances · Yards'
            : bag
              ? 'Your carry estimates · Yards'
              : 'Customize your 14 clubs and enter your own carry distances.'}
        </Txt>
        {bag && <ClubDistances clubs={bag} />}
        {!demo && gpsClubs.size > 0 && (
          <View style={styles.group}>
            <Txt variant="heading">GPS distances</Txt>
            <Txt variant="caption" color={c.secondary}>
              Estimated average total distance, including roll
            </Txt>
            {Array.from(gpsClubs, ([name, { total, count }]) => (
              <View key={name} style={[styles.between, { flexWrap: 'wrap' }]}>
                <View style={{ flexShrink: 1 }}>
                  <Txt>{name}</Txt>
                  <Txt variant="caption" color={c.secondary}>
                    {count} {count === 1 ? 'shot' : 'shots'}
                  </Txt>
                </View>
                <Txt variant="strong">≈{Math.round(total / count)} yd</Txt>
              </View>
            ))}
          </View>
        )}
        {clubCounts.size > 0 && (
          <Tap style={styles.row} onPress={() => setShowShots(true)}>
            <Txt variant="caption" color={c.gold}>
              View simulated shots by club
            </Txt>
          </Tap>
        )}
        {showShots && (
          <Sheet title="Simulated shots" close={() => setShowShots(false)}>
            <Txt color={c.secondary}>
              Demo shots saved in the selected rounds. These do not measure club performance.
            </Txt>
            {Array.from(clubCounts, ([name, count]) => (
              <View key={name} style={styles.between}>
                <Txt style={{ flex: 1 }}>{name}</Txt>
                <Txt variant="strong">
                  {count} {count === 1 ? 'shot' : 'shots'}
                </Txt>
              </View>
            ))}
          </Sheet>
        )}
      </View>
      <View style={styles.group}>
        {demo ? (
          <Txt variant="heading">Handicap</Txt>
        ) : (
          <Section
            title="My profile"
            action="Edit profile"
            onPress={() => router.push('/edit-profile')}
          />
        )}
        <Txt color={c.secondary}>
          {demo
            ? golfer.estimatedHandicap.toFixed(1) + ' · Fixed demo estimate'
            : handicap === undefined
              ? 'You can also save a handicap you already know.'
              : handicapLabel(handicap) + ' · Self-reported handicap'}
        </Txt>
      </View>
    </Screen>
  );
}

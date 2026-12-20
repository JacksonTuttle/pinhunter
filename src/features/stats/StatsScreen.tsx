import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import {
  Button,
  Divider,
  Metric,
  Options,
  Panel,
  Screen,
  Section,
  Tap,
  Txt,
  styles,
} from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { Sheet } from '@/ui/Sheet';
import type { Length, Round } from '../play/golf';
import { latestLength, roundHistory } from '../play/history';
import { handicapLabel } from '../profile/profile';
import { RoundList } from '../play/RoundList';
import { ClubRow } from './ClubRow';
import { ScoreTrend } from './ScoreTrend';
import { MissChart } from './MissChart';
import { stats, breakdown } from './metrics';

const periods = ['Last 5', 'Last 10', 'All'] as const;
const labels = ['Birdie or better', 'Par', 'Bogey', 'Double or worse'];
const palette = [c.mint, c.blue, c.gold, '#AD9CD9'];

export default function StatsScreen() {
  const { data } = useGame();
  const rounds = roundHistory(data.rounds);
  return <Results key={rounds[0]?.id} rounds={rounds} demo={false} />;
}

export function DemoStats() {
  return <Results rounds={roundHistory([], 'Demo')} demo />;
}

function Results({ rounds, demo }: { rounds: Round[]; demo: boolean }) {
  const { data } = useGame();
  const [length, setLength] = useState<Length>(latestLength(rounds));
  const [period, setPeriod] = useState<(typeof periods)[number]>('All');
  const [metric, setMetric] = useState<'strokes' | 'putts'>('strokes');
  const [showShots, setShowShots] = useState(false);
  const group = rounds
    .filter((r) => r.scores.length === length)
    .slice(0, period === 'All' ? undefined : period === 'Last 5' ? 5 : 10);
  const summary = stats(group, length);
  const { buckets, fairway, gir, fairwayMisses, greenMisses, clubCounts } = breakdown(group);
  const bag = demo ? golfer.clubs : data.bag;
  const handicap = data.profile?.handicap;
  return (
    <Screen title={demo ? 'Demo stats' : 'Stats'} demo={demo} back={demo}>
      <View style={{ gap: 7 }}>
        <Options
          options={[18, 9] as const}
          label={(n) => n + ' holes'}
          selected={length}
          onSelect={setLength}
        />
        <View style={styles.between}>
          <Txt variant="caption" color={c.secondary} style={{ flex: 1 }}>
            {demo ? golfer.name + ' (sample)' : (data.profile?.name ?? 'My rounds')} ·{' '}
            {group.length} {group.length === 1 ? 'round' : 'rounds'}
          </Txt>
          {!demo && (
            <Tap style={{ justifyContent: 'center' }} onPress={() => router.push('/demo-stats')}>
              <Txt color={c.gold} variant="caption">
                View demo stats
              </Txt>
            </Tap>
          )}
        </View>
        <View style={styles.metrics}>
          <Metric label="Avg score" value={summary?.average ?? '–'} accent />
          <Divider />
          <Metric label="Best" value={summary?.best ?? '–'} />
          <Divider />
          <Metric label="Avg putts" value={summary?.putts ?? '–'} />
        </View>
      </View>
      {!summary ? (
        <Panel>
          <Txt variant="heading">No {length}-hole rounds yet</Txt>
          <Txt color={c.secondary}>
            Save a round to see your scoring trend, putting average and accuracy.
          </Txt>
          <Button
            label={data.active ? 'Resume round' : 'Go to Play'}
            onPress={() => (data.active ? router.push('/active-round') : router.navigate('/play'))}
          />
        </Panel>
      ) : (
        <>
          <View style={styles.line} />
          <View style={{ gap: 9 }}>
            <View style={styles.between}>
              <Txt variant="heading" style={{ flex: 1 }}>
                {metric === 'strokes' ? 'Scoring trend' : 'Putting trend'}
              </Txt>
              <Tap
                style={{ justifyContent: 'center' }}
                onPress={() => setMetric((m) => (m === 'strokes' ? 'putts' : 'strokes'))}
              >
                <Txt variant="caption" color={c.gold}>
                  {metric === 'strokes' ? 'Show putts' : 'Show strokes'}
                </Txt>
              </Tap>
            </View>
            <Options options={periods} selected={period} onSelect={setPeriod} />
            <ScoreTrend key={length + period} group={group} metric={metric} />
          </View>
          <View style={styles.group}>
            <Txt variant="heading">Scoring mix</Txt>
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
                <View key={label} style={[styles.row, { width: '50%', paddingRight: 10, gap: 6 }]}>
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
            <Txt variant="heading">Accuracy</Txt>
            {[fairway, gir].map((item, i) => (
              <View key={i} style={styles.between}>
                <Txt style={{ flex: 1 }}>{i ? 'Greens in regulation' : 'Fairways hit'}</Txt>
                <Txt variant="caption" color={item.count ? c.mint : c.secondary}>
                  {item.percent === null
                    ? 'No entries'
                    : item.percent + '% · ' + item.count + ' logged'}
                </Txt>
              </View>
            ))}
            {(!gir.count || !fairway.count) && (
              <Txt variant="caption" color={c.secondary}>
                Mark fairways and greens when scoring to see your percentages.
              </Txt>
            )}
          </View>
          <MissChart fairway={fairwayMisses} gir={greenMisses} />
        </>
      )}
      <View style={styles.line} />
      <View style={styles.group}>
        {demo ? (
          <Txt variant="heading">Demo bag</Txt>
        ) : (
          <Section title="My bag" action="Edit bag" onPress={() => router.push('/bag')} />
        )}
        {bag?.map((club) => (
          <ClubRow key={club.name} {...club} />
        ))}
        <Txt variant="caption" color={c.secondary}>
          {demo
            ? 'Demo carry distances · Yards'
            : bag
              ? 'Your carry estimates · Yards'
              : 'Customize your 14 clubs and enter your own carry distances.'}
        </Txt>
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
            title="Handicap"
            action="Edit profile"
            onPress={() => router.push('/edit-profile')}
          />
        )}
        <Txt color={c.secondary}>
          {demo
            ? golfer.estimatedHandicap.toFixed(1) + ' · Fixed demo estimate'
            : handicap === undefined
              ? 'Add your handicap in your profile if you know it.'
              : handicapLabel(handicap) + ' · Self-reported'}
        </Txt>
      </View>
      <View>
        <Section
          title="Scorecards"
          action="History"
          onPress={() =>
            router.push(demo ? { pathname: '/history', params: { demo: '1' } } : '/history')
          }
        />
        <RoundList rounds={group.slice(0, 3)} />
        {!summary && (
          <Txt variant="caption" color={c.secondary}>
            Find practice rounds and other lengths in History.
          </Txt>
        )}
      </View>
    </Screen>
  );
}

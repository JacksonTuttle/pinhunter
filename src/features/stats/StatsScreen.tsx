import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Divider, Metric, Options, Screen, Section, Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { type Length } from '../play/golf';
import { RoundList } from '../play/RoundList';
import { ClubRow } from './ClubRow';
import { ScoreTrend } from './ScoreTrend';
import { MissChart } from './MissChart';
import { stats, breakdown } from './metrics';

const periods = ['Last 5', 'Last 10', 'All'] as const;
const labels = ['Birdie or better', 'Par', 'Bogey', 'Double or worse'];
const palette = [c.mint, c.blue, c.gold, '#AD9CD9'];

export default function StatsScreen() {
  const { data, rounds } = useGame();
  const [length, setLength] = useState<Length>(data.rounds[0]?.scores.length === 9 ? 9 : 18);
  const [period, setPeriod] = useState<(typeof periods)[number]>('All');
  const [metric, setMetric] = useState<'strokes' | 'putts'>('strokes');
  const [local, setLocal] = useState(false);
  const group = (local ? data.rounds : rounds)
    .filter((r) => r.scores.length === length)
    .slice(0, period === 'All' ? undefined : period === 'Last 5' ? 5 : 10);
  const summary = stats(group, length);
  const { buckets, fairway, gir, fairwayMisses, greenMisses, clubCounts } = breakdown(group);
  return (
    <Screen title="Stats">
      <View style={{ gap: 7 }}>
        <Options
          options={[18, 9] as const}
          label={(n) => n + ' holes'}
          selected={length}
          onSelect={setLength}
        />
        <View style={styles.between}>
          <Txt variant="caption" color={c.secondary} style={{ flex: 1 }}>
            {group.length} {group.length === 1 ? 'round' : 'rounds'} ·{' '}
            {local
              ? 'Yours'
              : group.every((r) => r.id.startsWith('sample-'))
                ? 'Demo'
                : 'Yours + demo'}
          </Txt>
          <Tap style={{ justifyContent: 'center' }} onPress={() => setLocal((v) => !v)}>
            <Txt color={c.gold} variant="caption">
              {local ? 'Include demo' : 'My rounds only'}
            </Txt>
          </Tap>
        </View>
        <View style={styles.metrics}>
          <Metric label="Avg score" value={summary?.average ?? '–'} accent />
          <Divider />
          <Metric label="Best" value={summary?.best ?? '–'} />
          <Divider />
          <Metric label="Avg putts" value={summary?.putts ?? '–'} />
        </View>
      </View>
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
        {summary ? (
          <ScoreTrend key={length + period + String(local)} group={group} metric={metric} />
        ) : (
          <Txt color={c.secondary}>Save your first {length}-hole round to see a trend.</Txt>
        )}
      </View>
      {summary && (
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
      )}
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
      <View style={styles.line} />
      <View style={styles.group}>
        <Section title="My bag" action="Edit bag" onPress={() => router.push('/bag')} />
        {(data.bag ?? golfer.clubs).map((club) => (
          <View key={club.name} style={{ gap: 3 }}>
            <ClubRow {...club} />
            {!!clubCounts.get(club.name) && (
              <Txt variant="caption" color={c.secondary}>
                {clubCounts.get(club.name)} demo{' '}
                {clubCounts.get(club.name) === 1 ? 'shot' : 'shots'}
              </Txt>
            )}
          </View>
        ))}
        <Txt variant="caption" color={c.secondary}>
          {data.bag ? 'Your carry estimates' : 'Demo carry distances'} · Yards
        </Txt>
      </View>
      <View style={styles.group}>
        <Txt variant="heading">Handicap</Txt>
        <Txt color={c.secondary}>
          {golfer.estimatedHandicap.toFixed(1)} is your demo estimate. No handicap history yet.
        </Txt>
      </View>
      <View>
        <Section title="Scorecards" action="History" onPress={() => router.push('/history')} />
        <RoundList rounds={group.slice(0, 3)} />
      </View>
    </Screen>
  );
}

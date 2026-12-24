import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { ChevronLeft, ChevronRight } from '@/ui/icons';
import { Txt, Tap, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { handicapLabel } from '../profile/profile';
import { dateLabel, totals, relativeLabel, type Round } from '../play/golf';

export type ScoreMetric = 'strokes' | 'putts' | 'relative';
type Point = { id: string; date: string; value: number };

export function ScoreTrend({ group, metric }: { group: Round[]; metric: ScoreMetric }) {
  const rounds = group
    .slice()
    .reverse()
    .map((r) => ({ id: r.id, date: r.date, value: totals(r)[metric] }));
  return <TrendPlot rounds={rounds} metric={metric} />;
}

export function TrendPlot({
  rounds,
  metric,
}: {
  rounds: Point[];
  metric: ScoreMetric | 'handicap';
}) {
  const estimate = metric === 'handicap';
  const unit = estimate ? 'estimate' : metric === 'relative' ? 'to par' : metric;
  const name = estimate ? 'estimate' : 'round';
  // Use integer tenths for the handicap axis so tick labels stay exact.
  const format = (n: number) =>
    estimate ? handicapLabel(n / 10) : metric === 'relative' ? relativeLabel(n) : String(n);
  const [selected, setSelected] = useState<string>();
  const [width, setWidth] = useState(0);
  const scores = rounds.map((r) => (estimate ? Math.round(r.value * 10) : r.value));
  if (!scores.length) return null;
  const index = rounds.some((r) => r.id === selected)
    ? rounds.findIndex((r) => r.id === selected)
    : rounds.length - 1;
  const round = rounds[index]!;
  const score = scores[index]!;
  const diff = index ? score - scores[index - 1]! : null;
  const minimum = Math.min(...scores);
  const low = estimate || metric === 'relative' ? minimum - 1 : Math.max(0, minimum - 1);
  const top = Math.max(...scores) + 1;
  const high = top + ((top - low) % 2);
  const points = scores.map((n, i) => ({
    x: scores.length === 1 ? 150 : 7 + (286 * i) / (scores.length - 1),
    y: 118 - (108 * (n - low)) / (high - low),
  }));
  const line = 'M' + points.map((p) => p.x + ' ' + p.y).join(' L');
  const color = estimate ? c.gold : metric === 'strokes' ? c.blue : c.mint;
  function pick(x: number) {
    if (width <= 0) return;
    const p = Math.max(0, Math.min(1, ((300 * x) / width - 7) / 286));
    setSelected(rounds[Math.round(p * (rounds.length - 1))]?.id);
  }
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.between}>
        <Tap
          style={{ justifyContent: 'center' }}
          accessibilityLabel={'Earlier ' + name}
          disabled={!index}
          onPress={() => setSelected(rounds[index - 1]?.id)}
        >
          <ChevronLeft size={21} color={c.secondary} />
        </Tap>
        <View style={{ alignItems: 'center', gap: 3, flex: 1 }} accessibilityLiveRegion="polite">
          <Txt variant="strong" style={{ textAlign: 'center', maxWidth: '100%' }}>
            {format(score)} {unit} · {dateLabel(round.date)}
          </Txt>
          <Txt
            variant="caption"
            style={{ textAlign: 'center', maxWidth: '100%' }}
            color={diff !== null && diff < 0 ? c.mint : c.secondary}
          >
            {diff === null
              ? 'First in range'
              : diff === 0
                ? 'Same as previous ' + name
                : estimate
                  ? (Math.abs(diff) / 10).toFixed(1) +
                    (diff > 0 ? ' higher' : ' lower') +
                    ' than previous'
                  : Math.abs(diff) + (diff > 0 ? ' more' : ' fewer') + ' than previous'}
          </Txt>
        </View>
        <Tap
          style={{ justifyContent: 'center', alignItems: 'flex-end' }}
          accessibilityLabel={'Later ' + name}
          disabled={index === rounds.length - 1}
          onPress={() => setSelected(rounds[index + 1]?.id)}
        >
          <ChevronRight size={21} color={c.secondary} />
        </Tap>
      </View>
      <View style={styles.row}>
        <View style={{ height: 128, justifyContent: 'space-between' }}>
          {[high, (high + low) / 2, low].map((v) => (
            <Txt key={v} variant="caption" color={c.secondary}>
              {format(v)}
            </Txt>
          ))}
        </View>
        <View
          accessible
          accessibilityLabel={`${rounds.length} ${name}s, ${dateLabel(rounds[0]!.date)} to ${dateLabel(rounds.at(-1)!.date)}. Range ${format(minimum)} to ${format(top - 1)} ${unit}. Use Earlier ${name} and Later ${name} to review each result.`}
          style={{ flex: 1, height: 128, touchAction: 'pan-y' }}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
          onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        >
          <View pointerEvents="none">
            <Svg width="100%" height={128} viewBox="0 0 300 128" preserveAspectRatio="none">
              {[10, 64, 118].map((y) => (
                <Line
                  key={y}
                  x1={0}
                  x2={300}
                  y1={y}
                  y2={y}
                  stroke={c.stroke}
                  strokeDasharray="3 4"
                />
              ))}
              <Path d={line} stroke={color} fill="none" strokeWidth={2.4} strokeLinejoin="round" />
              <Line
                x1={points[index]!.x}
                x2={points[index]!.x}
                y1={4}
                y2={124}
                stroke={c.gold}
                strokeDasharray="3 4"
              />
              {points.map(({ x, y }, i) => (
                <Circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i === index ? 5 : scores.length > 25 ? 1 : 3}
                  fill={i === index ? c.lightGold : c.navy}
                  stroke={i === index ? c.gold : color}
                  strokeWidth={1.8}
                />
              ))}
            </Svg>
          </View>
        </View>
      </View>
      <View style={[styles.between, { flexWrap: 'wrap' }]}>
        <Txt variant="caption" color={c.secondary}>
          {dateLabel(rounds[0]!.date)}
        </Txt>
        {rounds.length > 1 && (
          <Txt variant="caption" color={c.secondary}>
            {dateLabel(rounds.at(-1)!.date)}
          </Txt>
        )}
      </View>
    </View>
  );
}

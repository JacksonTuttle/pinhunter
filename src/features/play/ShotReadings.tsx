import { useMemo } from 'react';
import { View } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { demoHints, shotQuestions } from './shotHints';
import { describe } from './accuracy';
import { confirmEstimate, shotEstimates, type ShotEstimate } from './shotAccuracy';
import { holesFor, type Card } from './yardages';
import { gpsEstimates, type GpsShot } from './gpsShots';
import type { DemoShot, Score } from './golf';

function label({ field, result }: ShotEstimate) {
  const name = field === 'fairway' ? 'Fairway' : 'Green';
  if (result === 'Unclear') return name + ' · Too close to call';
  if (result === 'Hit') return field === 'fairway' ? 'Fairway hit' : 'Green in regulation';
  return name + ' missed ' + result.toLowerCase();
}

interface Props {
  card: Card | undefined;
  index: number;
  shots?: DemoShot[];
  measured?: GpsShot[];
  rehearsal?: boolean;
}

export function useShotReview({ card, index, shots, measured }: Props) {
  return useMemo(() => {
    const gps = !!measured?.length;
    const estimates = gps
      ? gpsEstimates(measured, holesFor(card)[index]!.par)
      : shotEstimates(card, index, shots ?? []);
    const hints = gps ? measured : demoHints(card, index, shots ?? []);
    return { estimates, hints, gps };
  }, [card, index, shots, measured]);
}

export function ShotReadings(props: Props) {
  const review = useShotReview(props);
  return <ShotResults review={review} rehearsal={props.rehearsal} />;
}

export function ShotResults({
  review,
  entry,
  rehearsal,
}: {
  review: ReturnType<typeof useShotReview>;
  rehearsal?: boolean;
  entry?: { score: Score; change: (fn: (current: Score) => Score) => void };
}) {
  const { estimates, hints, gps } = review;
  const questions = entry || rehearsal ? [] : shotQuestions(hints.slice(-1));
  if (!estimates.length && !questions.length) return null;
  return (
    <View style={{ gap: entry ? space.xs : space.sm }}>
      <Txt variant="caption" color={c.secondary}>
        {rehearsal
          ? 'Sample results'
          : entry
            ? (gps ? 'GPS' : 'Demo') + ' estimates · Confirm only if your shots match.'
            : (gps ? 'GPS' : 'Map') + ' estimates · Review in Score'}
      </Txt>
      {estimates.map((item) => {
        const { field, stroke, result } = item;
        const title = label(item);
        const entered = entry && entry.score[field] !== undefined;
        if (!entry)
          return (
            <Txt key={field} variant="strong" color={c.lightGold}>
              Shot {stroke} · {title}
            </Txt>
          );
        if (!entered && field === 'gir' && result === 'Hit' && entry.score.penalties)
          return (
            <Txt key={field} variant="caption" color={c.secondary}>
              Penalty logged. Check when you reached the green and enter it below.
            </Txt>
          );
        if (entered || result === 'Unclear')
          return (
            <View key={field} style={[styles.between, { minHeight: 44, flexWrap: 'wrap' }]}>
              <Txt variant="caption" style={{ flexShrink: 1 }}>
                {entered ? describe(entry.score, field) : title}
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                {entered ? 'Entered' : 'Choose below'}
              </Txt>
            </View>
          );
        return (
          <Tap
            key={field}
            style={styles.between}
            haptic
            accessibilityLabel={
              'Confirm ' + title.toLowerCase() + (gps ? ', GPS shot ' : ', demo shot ') + stroke
            }
            onPress={() => entry.change((old) => confirmEstimate(old, item))}
          >
            <Txt variant="strong" style={{ flex: 1 }}>
              {title}
            </Txt>
            <Txt variant="strong" color={c.lightGold}>
              Confirm
            </Txt>
          </Tap>
        );
      })}
      {questions.map(({ key, question }) => (
        <Txt key={key} variant="caption" color={c.lightGold}>
          {question}
        </Txt>
      ))}
    </View>
  );
}

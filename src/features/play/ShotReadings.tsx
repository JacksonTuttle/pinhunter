import { useMemo } from 'react';
import { View } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { demoHints, shotQuestions } from './shotHints';
import {
  acceptReview,
  describe,
  needsReview,
  pendingReview,
  reviewKey,
  type Target,
} from './accuracy';
import { confirmEstimate, type ShotEstimate } from './shotAccuracy';
import { accuracyEstimates, canAutoSave } from './scoreReview';
import type { Card } from './yardages';
import type { GpsShot } from './gpsShots';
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
    const estimates = accuracyEstimates(card, index, shots, measured);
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
  entry?: { score: Score; change: (fn: (current: Score) => Score) => void; firstEntry: boolean };
}) {
  const { estimates, hints, gps } = review;
  const questions = entry || rehearsal ? [] : shotQuestions(hints.slice(-1));
  const fields: Target[] = ['fairway', 'gir'];
  if (!estimates.length && !questions.length && !(entry && needsReview(entry.score))) return null;
  const auto = entry?.firstEntry && estimates.some((item) => canAutoSave(entry.score, item));
  const estimateSource = gps ? 'GPS' : 'Demo';
  return (
    <View style={{ gap: entry ? space.xs : space.sm }}>
      {(!entry || auto) && (
        <Txt variant="caption" color={c.secondary}>
          {rehearsal
            ? 'Sample results'
            : entry
              ? estimateSource + ' estimates · Confirm now or save for review when you advance.'
              : (gps ? 'GPS' : 'Map') + ' estimates · Review in Score'}
        </Txt>
      )}
      {fields.map((field) => {
        if (entry && pendingReview(entry.score, field)) {
          const title =
            field === 'gir' && entry.score.gir
              ? 'Green in regulation'
              : describe(entry.score, field);
          const source = entry.score[reviewKey[field]] === 'gps' ? 'GPS' : 'Demo';
          return (
            <Tap
              key={field}
              style={[styles.between, { gap: space.sm, minHeight: 48, paddingVertical: space.xs }]}
              haptic
              accessibilityLabel={
                'Confirm ' + title.toLowerCase() + ', auto-saved ' + source + ' estimate'
              }
              accessibilityHint="Confirm this estimate or choose a different result below."
              onPress={() => entry.change((old) => acceptReview(old, field))}
            >
              <View style={{ flex: 1, gap: space.xs }}>
                <Txt variant="strong">{title}</Txt>
                <Txt variant="caption" color={c.secondary}>
                  {source} estimate · Saved for review
                </Txt>
              </View>
              <Txt variant="strong" color={c.lightGold}>
                Confirm
              </Txt>
            </Tap>
          );
        }
        const item = estimates.find((result) => result.field === field);
        if (!item) return null;
        const { stroke, result } = item;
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
            <View key={field} style={[styles.between, { minHeight: 48, flexWrap: 'wrap' }]}>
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
            <View style={{ flex: 1 }}>
              <Txt variant="strong">{title}</Txt>
              {!auto && (
                <Txt variant="caption" color={c.secondary}>
                  {estimateSource} estimate
                </Txt>
              )}
            </View>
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

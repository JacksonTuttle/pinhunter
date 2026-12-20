import { useMemo } from 'react';
import { View } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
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
  entry?: { score: Score; change: (fn: (current: Score) => Score) => void };
}

export function ShotReadings({
  card,
  index,
  shots,
  entry,
  measured = entry?.score.gpsShots,
  rehearsal,
}: Props) {
  const estimates = useMemo(
    () =>
      measured?.length
        ? gpsEstimates(measured, holesFor(card)[index]!.par)
        : shotEstimates(card, index, shots ?? []),
    [card, index, shots, measured],
  );
  if (!estimates.length) return null;
  return (
    <View style={{ gap: entry ? space.xs : space.sm }}>
      <Txt variant="caption" color={c.secondary}>
        {rehearsal
          ? 'Sample results'
          : entry
            ? (measured?.length ? 'GPS' : 'Demo') + ' estimates · Confirm only if your shots match.'
            : (measured?.length ? 'GPS' : 'Map') + ' estimates · Review in Score'}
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
              'Confirm ' +
              title.toLowerCase() +
              (measured?.length ? ', GPS shot ' : ', demo shot ') +
              stroke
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
    </View>
  );
}

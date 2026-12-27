import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { Options, Tap, Txt, styles } from '@/ui/components';
import { ChevronRight } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c, space } from '@/ui/theme';
import { courseFor, dateLabel } from '../play/golf';
import { handicapLabel } from '../profile/profile';
import { TrendPlot } from './ScoreTrend';
import { estimateHandicap } from './handicap';
import { routingLabel } from '../play/yardages';
import { ratingSets, type RatingSet } from './teeRatings';

export function useHandicap() {
  const {
    data: { rounds, ratingSet },
  } = useGame();
  return useMemo(() => ratingSet && estimateHandicap(rounds, ratingSet), [rounds, ratingSet]);
}

function status(result: ReturnType<typeof estimateHandicap>) {
  const n = result.recent.length;
  if (result.value === undefined) return n + ' of 3 scores';
  return 'Best ' + result.best.length + ' of ' + n;
}

export function HandicapRow({ trend = false }: { trend?: boolean } = {}) {
  const {
    data: { ratingSet },
    update,
  } = useGame();
  const [open, setOpen] = useState(false);
  const result = useHandicap();
  const points = result?.progression.slice(-20) ?? [];
  const chart =
    points.length > 1 && points.some((p) => dateLabel(p.date) !== dateLabel(points[0]!.date));
  const label = result?.value === undefined ? undefined : handicapLabel(result.value);
  const detail = result
    ? status(result) + ' · ' + ratingSet + '’s ratings'
    : 'Choose tee ratings to get started';
  return (
    <>
      <Tap
        style={styles.between}
        accessibilityLabel={['Estimated handicap', label, detail].filter(Boolean).join(', ')}
        accessibilityHint="Opens tee ratings and score details"
        onPress={() => setOpen(true)}
      >
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt variant="subheading">Estimated handicap</Txt>
          <Txt variant="caption" color={result ? c.secondary : c.gold}>
            {detail}
          </Txt>
        </View>
        {label && (
          <Txt variant="number" color={c.lightGold}>
            {label}
          </Txt>
        )}
        <ChevronRight size={18} color={c.gold} />
      </Tap>
      {trend && chart && (
        <View style={styles.group}>
          <TrendPlot key={ratingSet} rounds={points} metric="handicap" />
          <Txt variant="caption" color={c.secondary}>
            Last {points.length} estimates · All eligible rounds across Stats filters. Unofficial.
          </Txt>
        </View>
      )}
      {trend && result?.value !== undefined && !chart && (
        <Txt variant="caption" color={c.secondary}>
          Finish another rated score on a different day to see your handicap trend.
        </Txt>
      )}
      {open && (
        <Sheet title="Estimated handicap" close={() => setOpen(false)}>
          <View style={styles.group}>
            <Txt variant="strong">Tee ratings</Txt>
            <Options<RatingSet | ''>
              options={ratingSets}
              selected={ratingSet ?? ''}
              label={(value) => value + '’s'}
              onSelect={(value) => {
                if (value && value !== ratingSet)
                  update((current) => ({ ...current, ratingSet: value }));
              }}
            />
            <Txt variant="caption" color={c.secondary}>
              Your choice applies to all saved rounds, across all Stats filters.
            </Txt>
          </View>
          <View style={styles.group} accessibilityLiveRegion="polite">
            {result && (
              <View style={[styles.between, { flexWrap: 'wrap' }]}>
                <Txt variant="heading">{status(result)}</Txt>
                {label && (
                  <Txt variant="title" color={c.lightGold}>
                    {label}
                  </Txt>
                )}
              </View>
            )}
            {!label && (
              <Txt>
                Your first estimate needs three rated 18-hole scores. Only personal rounds count.
              </Txt>
            )}
            {result && result.adjustment !== 0 && (
              <Txt color={c.secondary}>
                With {result.recent.length} scores, we subtract {-result.adjustment} from{' '}
                {result.best.length === 1
                  ? 'your lowest differential'
                  : 'the average of your two lowest differentials'}
                .
              </Txt>
            )}
            <Txt color={c.secondary}>
              PinTheory pairs two different nines from the same tees when they form a rated 18-hole
              course. Playing the same nine twice is excluded.
            </Txt>
            {result && result.unmatched > 0 && (
              <Txt>
                {result.unmatched} {result.unmatched === 1 ? 'nine needs' : 'nines need'} a matching
                half.
              </Txt>
            )}
            {result && result.unrated > 0 && (
              <Txt>
                {result.unrated} {result.unrated === 1 ? 'round has' : 'rounds have'} no matching
                tee rating.
              </Txt>
            )}
            {result && result.simulated > 0 && (
              <Txt>
                {result.simulated} {result.simulated === 1 ? 'round excluded' : 'rounds excluded'}{' '}
                for simulated shots.
              </Txt>
            )}
            <Txt variant="caption" color={c.secondary}>
              This local estimate handles nines differently from an official Handicap Index. No
              scores are posted to GHIN.
            </Txt>
          </View>
          {result && result.recent.length > 0 && (
            <>
              <View style={styles.line} />
              <View style={styles.group}>
                <Txt accessibilityRole="header" variant="heading">
                  Score differentials
                </Txt>
                <Txt color={c.secondary}>
                  Course and slope ratings put scores on the same scale. We use the lowest
                  differentials, up to 8 of your last 20 scores. Hole limits only affect the
                  adjusted score.
                </Txt>
              </View>
              {result.recent.map((score, i) => {
                const used = result.best.includes(score);
                return (
                  <View key={i} style={styles.between} accessible>
                    <View style={{ flex: 1, gap: space.xs }}>
                      <Txt variant="strong">
                        {courseFor(score.card).name} · {score.card.tee}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        {routingLabel(score.card, 18) && routingLabel(score.card, 18) + ' · '}
                        {dateLabel(score.date)}
                        {score.paired ? ' · Paired nines' : ''}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        {score.gross} gross
                        {score.adjusted !== score.gross ? ' · ' + score.adjusted + ' adjusted' : ''}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        Rating {score.course.toFixed(1)} · Slope {score.slope}
                      </Txt>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: space.xs }}>
                      <Txt variant="subheading">{score.differential.toFixed(1)}</Txt>
                      {used && (
                        <Txt variant="caption" color={c.lightGold}>
                          Used
                        </Txt>
                      )}
                    </View>
                  </View>
                );
              })}
            </>
          )}
        </Sheet>
      )}
    </>
  );
}

import { ShortGameTotals } from './ShortGameFields';
import { countSummary } from './shortGame';
import { describe } from './accuracy';
import { useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { colors as c } from '@/ui/theme';
import { Divider, Metric, Tap, Txt, styles } from '@/ui/components';
import { ChevronDown, ChevronUp, ChevronRight } from '@/ui/icons';
import { distance, tee } from './geometry';
import { holesFor, layout, teeLabel, type Hole } from './yardages';
import {
  courseIndex,
  relativeLabel,
  shotEnd,
  totals,
  type Score,
  type Round,
  type InProgress,
} from './golf';
import { cardSummary, resultName } from './scoring';

export function Scorecard({
  round,
  onEdit,
  inProgress = false,
}: {
  round: Round | InProgress;
  onEdit?: (i: number) => void;
  inProgress?: boolean;
}) {
  const { scores, card } = round;
  const first = courseIndex(round, 0);
  const holes = holesFor(card);
  const { strokes, relative, putts, count } = cardSummary(round, inProgress);
  const sections = [0, 9].filter((start) => start < scores.length);
  return (
    <View style={{ gap: 18 }}>
      <Txt variant="caption" color={c.lightGold}>
        {card
          ? teeLabel(card) +
            ' · ' +
            layout(
              'length' in round ? round.length : scores.length,
              card,
              round.startHole,
            ).yards.toLocaleString('en-US') +
            ' yd'
          : 'Original demo · Practice layout'}
      </Txt>
      <View style={[styles.metrics, s.summary]}>
        <Metric label="Strokes" value={count ? strokes : '—'} accent />
        <Divider />
        <Metric label="To par" value={count ? relativeLabel(relative) : '—'} />
        <Divider />
        <Metric label="Putts" value={count ? putts : '—'} />
      </View>
      {inProgress && (
        <Txt variant="caption" color={c.secondary}>
          {count ? `Totals through hole ${first + count}` : 'No completed holes yet'} · Hole{' '}
          {first + scores.length} in progress
        </Txt>
      )}
      {sections.map((start) => {
        const nine = scores.slice(start, start + 9);
        const counted = scores.slice(start, Math.min(start + 9, count));
        const subtotal = totals(round, start, Math.min(start + 9, count));
        return (
          <View key={start}>
            <View style={[styles.between, { marginBottom: 8, flexWrap: 'wrap' }]}>
              <Txt variant="heading">{first + start === 0 ? 'Front nine' : 'Back nine'}</Txt>
              {counted.length > 0 && (
                <Txt variant="caption" color={c.lightGold}>
                  Par {subtotal.par} · {subtotal.strokes}{' '}
                  {subtotal.strokes === 1 ? 'stroke' : 'strokes'}
                </Txt>
              )}
            </View>
            <View style={[s.row, { minHeight: 34 }]}>
              {['Hole', 'Par', ...(card ? ['Yds'] : []), 'Score', 'Putts', 'Result'].map(
                (label, i) => (
                  <Txt
                    key={label}
                    variant="caption"
                    maxFontSizeMultiplier={1.3}
                    style={[s.cell, label === 'Result' && s.result, { fontSize: 12 }]}
                    color={c.secondary}
                  >
                    {label}
                  </Txt>
                ),
              )}
              {onEdit && <View style={{ width: 15 }} />}
            </View>
            {nine.map((score, i) => (
              <HoleRow
                hole={holes[first + start + i]!}
                showYards={!!card}
                key={start + i}
                index={first + start + i}
                score={score}
                draft={start + i >= count}
                onEdit={onEdit ? () => onEdit(start + i) : undefined}
              />
            ))}
            <View style={styles.line} />
          </View>
        );
      })}
      {onEdit && (
        <Txt variant="caption" color={c.secondary}>
          Tap a hole to edit your score or stats.
        </Txt>
      )}
      <ShortGameTotals scores={scores.slice(0, count)} />
      <HoleDetails scores={scores} first={first} />
    </View>
  );
}

function HoleRow({
  hole,
  showYards,
  score,
  index,
  draft,
  onEdit,
}: {
  score: Score;
  index: number;
  hole: Hole;
  showYards: boolean;
  draft: boolean;
  onEdit?: () => void;
}) {
  const { par, yards } = hole;
  const delta = score.strokes - par;
  const { fontScale } = useWindowDimensions();
  const accent = draft ? c.lightGold : delta < 0 ? c.mint : delta > 0 ? c.lightGold : c.pearl;
  const shape = { borderRadius: delta < 0 ? 40 : 5, borderColor: accent };
  const name = draft ? 'Draft' : resultName(score.strokes, par, true);
  const marked = !!delta && !draft;
  const double = marked && Math.abs(delta) > 1;
  const row = (
    <View style={[s.row, draft && s.draft]}>
      <Txt variant="strong" style={s.cell} maxFontSizeMultiplier={1.45}>
        {index + 1}
      </Txt>
      <Txt variant="body" style={s.cell} color={c.secondary} maxFontSizeMultiplier={1.45}>
        {par}
      </Txt>
      {showYards && (
        <Txt variant="caption" maxFontSizeMultiplier={1.3} style={s.cell} color={c.secondary}>
          {yards}
        </Txt>
      )}
      <View style={s.markCell}>
        <View style={[s.mark, shape, double && s.outline]}>
          <View
            style={[
              s.mark,
              shape,
              marked && s.outline,
              { minWidth: Math.min(36, 28 * fontScale), minHeight: Math.min(36, 28 * fontScale) },
            ]}
          >
            <Txt variant="strong" color={accent} maxFontSizeMultiplier={1.35}>
              {score.strokes}
            </Txt>
          </View>
        </View>
      </View>
      <Txt variant="body" style={s.cell} maxFontSizeMultiplier={1.45}>
        {score.putts}
      </Txt>
      <Txt variant="caption" style={s.result} color={accent} maxFontSizeMultiplier={1.3}>
        {name}
      </Txt>
      {onEdit && <ChevronRight size={15} color={c.secondary} />}
    </View>
  );
  const label = [
    `hole ${index + 1}`,
    `par ${par}`,
    ...(showYards ? [`${yards} yards`] : []),
    `${score.strokes} ${score.strokes === 1 ? 'stroke' : 'strokes'}`,
    `${score.putts} ${score.putts === 1 ? 'putt' : 'putts'}`,
    draft ? 'draft' : resultName(score.strokes, par),
  ].join(', ');
  return onEdit ? (
    <Tap accessibilityLabel={'Edit ' + label} onPress={onEdit}>
      {row}
    </Tap>
  ) : (
    <View accessible accessibilityLabel={label}>
      {row}
    </View>
  );
}

function HoleDetails({ scores, first }: { scores: Score[]; first: number }) {
  const [open, setOpen] = useState(false);
  const details = scores
    .map((score, i) => ({ score, i, counts: countSummary(score) }))
    .filter(
      ({ score, counts }) =>
        !!counts ||
        score.shots?.length ||
        score.gpsShots?.length ||
        score.gir !== undefined ||
        score.fairway !== undefined,
    );
  if (!details.length) return null;
  return (
    <View style={styles.group}>
      <Tap
        style={styles.between}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
      >
        <Txt variant="subheading">Hole details</Txt>
        {open ? <ChevronUp color={c.gold} size={18} /> : <ChevronDown color={c.gold} size={18} />}
      </Tap>
      {open &&
        details.map(({ score, i, counts }) => (
          <View key={i} style={{ gap: 5 }}>
            <Txt variant="strong">Hole {first + i + 1}</Txt>
            {score.fairway !== undefined && (
              <Txt variant="caption" color={c.secondary}>
                {describe(score, 'fairway')}
              </Txt>
            )}
            {score.gir !== undefined && (
              <Txt variant="caption" color={c.secondary}>
                {score.gir ? 'Green in regulation' : describe(score, 'gir')}
              </Txt>
            )}
            {!!counts && (
              <Txt variant="caption" color={c.secondary}>
                {counts}
              </Txt>
            )}
            {score.gpsShots?.map((item, n) => (
              <Txt key={'gps' + n} variant="caption" color={c.mint}>
                GPS shot {n + 1} · {item.club} · {item.yards} yd ±{item.errorYards}
              </Txt>
            ))}
            {score.shots?.map((item, n) => (
              <Txt key={n} variant="caption" color={c.lightGold}>
                Demo shot {n + 1} · {item.club} ·{' '}
                {Math.round(distance(n ? shotEnd(score.shots![n - 1]!) : tee, shotEnd(item)))} yd
              </Txt>
            ))}
          </View>
        ))}
    </View>
  );
}

const s = StyleSheet.create({
  summary: { paddingVertical: 12, borderRadius: 18, backgroundColor: '#162938' },
  row: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    minHeight: 47,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.stroke,
  },
  cell: { flex: 1, textAlign: 'center' },
  result: { flex: 1.5, textAlign: 'center' },
  markCell: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  mark: { alignItems: 'center', justifyContent: 'center' },
  outline: { padding: 2, borderWidth: 1.25 },
  draft: { backgroundColor: '#D9B76D0E' },
});

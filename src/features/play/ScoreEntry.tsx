import { reviewFor, reviewNote } from './mapReview';
import { OutcomeTarget } from './OutcomeTarget';
import { ScoreMark } from './ScoreMark';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { imageryCredit, mapHoles } from '../terrain/land';
import { ShotResults, useShotReview } from './ShotReadings';
import { shotQuestions } from './shotHints';
import { ShortGameFields } from './ShortGameFields';
import { describe, needsReview } from './accuracy';
import { useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
  type ViewStyle,
} from 'react-native';
import { Button, Gold, Tap, Txt, styles } from '@/ui/components';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  TableProperties,
} from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { useReducedMotion } from '@/ui/useReducedMotion';
import { colors as c, radius, space } from '@/ui/theme';
import { useGame } from '@/services/GameProvider';
import {
  courseIndex,
  courseFor,
  roundLabel,
  editHole,
  canChooseEleven,
  chooseEleven,
  isScored,
  nextUnscored,
  maxStrokes,
  relativeLabel,
  sumScores,
  type InProgress,
  type Score,
} from './golf';
import { holesFor, type Card } from './yardages';
import { Eleventh } from './YardageGuide';
import { trackedScore, pickScore, quickPutts, resultName, strokeRow } from './scoring';

type Change = (update: (current: Score) => Score) => void;
type Field = 'strokes' | 'putts';

// Only the exposed area above the sheet needs a still aerial. Never mount GL or GPS here.
function ScoreCover({ round }: { round: InProgress }) {
  const [height, resize] = useState(0);
  const { top } = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const base = mapHoles(round.card)[courseIndex(round, round.index)]!;
  const available = height - top - 26;
  const showTitle = available > 100 * fontScale;
  return (
    <View
      style={{ flex: 1, backgroundColor: c.navy }}
      onLayout={(e) => resize(e.nativeEvent.layout.height)}
    >
      {available > 42 * fontScale && (
        <>
          <CoursePortrait hole={base} />
          <LinearGradient
            style={StyleSheet.absoluteFill}
            colors={['#07131D44', '#07131D28', '#07131DEF']}
          />
          <View
            style={[
              styles.content,
              { position: 'absolute', left: 0, right: 0, bottom: 26 + space.md, gap: space.xs },
            ]}
          >
            {showTitle && (
              <Txt variant="heading" numberOfLines={1}>
                {courseFor(round.card).name}
              </Txt>
            )}
            <Txt variant="caption" numberOfLines={1}>
              {roundLabel(round)} · {imageryCredit(base.land)}
            </Txt>
          </View>
        </>
      )}
    </View>
  );
}

export function ScoreEntry({
  round,
  scoresOnly,
  step,
  close,
  changeHole,
  card,
  showStats,
  toggleStats,
  continuous,
  toggleContinuous,
}: {
  round: InProgress;
  scoresOnly: boolean;
  step: (slot: number | null, confirm: boolean) => void;
  close: () => void;
  changeHole: () => void;
  card: () => void;
  showStats: boolean;
  toggleStats: () => void;
  continuous: boolean;
  toggleContinuous: () => void;
}) {
  const { update } = useGame();
  const scroll = useRef<ScrollViewInstance>(null);
  const { fontScale } = useWindowDimensions();
  const { scores, index, length } = round;
  const hole = courseIndex(round, index);
  const next = nextUnscored(round);
  const last = next === null;
  const result = sumScores(round, (i) => i === index || isScored(round, i));
  const change = (fn: (current: InProgress) => InProgress) =>
    update((d) =>
      d.active?.id === round.id && d.active.index === index ? { ...d, active: fn(d.active) } : d,
    );
  return (
    <Sheet
      scrollRef={scroll}
      scrollKey={index}
      cover={scoresOnly && round.card ? <ScoreCover round={round} /> : undefined}
      title={<HoleTitle index={hole} selected={round.card} card={card} changeHole={changeHole} />}
      close={close}
      footer={
        <View style={{ gap: space.xs }}>
          <View style={[styles.between, { flexWrap: 'wrap' }]}>
            <View style={{ flex: 1 }} accessible accessibilityLiveRegion="polite">
              <Txt variant="strong">
                {result.strokes} {result.strokes === 1 ? 'stroke' : 'strokes'} ·{' '}
                <Txt variant="strong" color={c.lightGold}>
                  {relativeLabel(result.relative)}
                </Txt>
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                {isScored(round, index)
                  ? `Total · ${result.count} ${result.count === 1 ? 'hole' : 'holes'}`
                  : 'With this hole'}
              </Txt>
            </View>
            {!last && (
              <Tap
                accessibilityRole="checkbox"
                haptic
                accessibilityLabel="Keep open"
                aria-checked={continuous}
                accessibilityState={{ checked: continuous }}
                accessibilityHint="Keep score entry open when moving between holes."
                onPress={toggleContinuous}
                style={styles.row}
              >
                <View
                  style={[s.check, continuous && { backgroundColor: c.gold, borderColor: c.gold }]}
                >
                  {continuous && <Check size={15} color={c.navy} strokeWidth={3} />}
                </View>
                <Txt variant="caption" color={continuous ? c.lightGold : c.pearl}>
                  Keep open
                </Txt>
              </Tap>
            )}
          </View>
          <View style={styles.row}>
            {index > 0 && (
              <Tap
                accessibilityLabel="Previous hole"
                style={s.previous}
                onPress={() => step(index - 1, false)}
              >
                <ChevronLeft color={c.pearl} size={23} />
              </Tap>
            )}
            <View style={{ flex: 1 }}>
              <Button
                label={
                  last
                    ? 'Review scorecard'
                    : next === index + 1
                      ? 'Next hole'
                      : 'Continue to hole ' + (courseIndex(round, next) + 1)
                }
                icon={last ? TableProperties : ArrowRight}
                onPress={() => step(next, true)}
              />
            </View>
          </View>
        </View>
      }
    >
      <View
        style={s.progress}
        accessible
        accessibilityLabel={`Hole ${hole + 1}, ${index + 1} of ${length}`}
      >
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            style={[
              s.segment,
              {
                backgroundColor: i === index ? c.lightGold : isScored(round, i) ? c.gold : c.stroke,
                opacity: i === index ? 1 : 0.68,
              },
            ]}
          />
        ))}
      </View>
      {scoresOnly && (round.testMode || round.practice) && (
        <Txt variant="caption" color={c.lightGold}>
          Practice · Excluded from personal stats
        </Txt>
      )}
      {fontScale > 1.5 && <HoleDetails index={hole} selected={round.card} />}
      <ScoreFields
        scroll={scroll}
        key={index}
        selected={round.card}
        index={hole}
        score={scores[index]!}
        firstEntry={!isScored(round, index)}
        change={(fn) => change((r) => editHole(r, fn(r.scores[index]!)))}
        showStats={showStats}
        toggleStats={toggleStats}
      />
      {hole === 10 && round.card && canChooseEleven(round) && (
        <Eleventh
          card={round.card}
          select={({ short11 }) => change((r) => chooseEleven(r, short11))}
        />
      )}
    </Sheet>
  );
}

function HoleDetails({ index, selected }: { index: number; selected: Card | undefined }) {
  const hole = holesFor(selected)[index]!;
  return (
    <Txt variant="caption" color={c.secondary} style={{ maxWidth: '100%' }}>
      Par {hole.par} · {selected ? `${selected.tee} · ${hole.yards} yd` : 'Original demo'}
    </Txt>
  );
}

function HoleTitle({
  index,
  selected,
  card,
  changeHole,
}: {
  index: number;
  selected: Card | undefined;
  card?: () => void;
  changeHole?: () => void;
}) {
  const { fontScale } = useWindowDimensions();
  const { saved, saveError } = useGame();
  return (
    <View style={[styles.row, { gap: 10 }]}>
      <View style={[styles.row, { flex: 1, flexWrap: 'wrap', rowGap: 0 }]}>
        {changeHole ? (
          <Tap
            accessibilityLabel="Change hole"
            accessibilityValue={{ text: 'Hole ' + (index + 1) }}
            onPress={changeHole}
            style={[styles.row, { gap: space.xs }]}
          >
            <Txt variant="heading" accessibilityLiveRegion="polite">
              Hole {index + 1}
            </Txt>
            <ChevronDown size={16} color={c.lightGold} />
          </Tap>
        ) : (
          <Txt
            accessibilityRole="header"
            variant="heading"
            accessibilityLiveRegion="polite"
            style={{ maxWidth: '100%' }}
          >
            Edit hole {index + 1}
          </Txt>
        )}
        {fontScale <= 1.5 && <HoleDetails index={index} selected={selected} />}
      </View>
      {card && (
        <Tap
          accessibilityLabel="View scorecard"
          accessibilityValue={{
            text: saved ? 'Saved on device' : saveError ? 'Not saved' : 'Saving',
          }}
          onPress={card}
          style={s.center}
        >
          <TableProperties color={c.lightGold} size={21} />
          <Txt variant="caption" color={saveError ? c.danger : c.secondary}>
            {saved ? 'Saved' : saveError ? 'Not saved' : 'Saving…'}
          </Txt>
        </Tap>
      )}
    </View>
  );
}

export function Correction({
  selected,
  index,
  initial,
  save,
  cancel,
}: {
  index: number;
  selected: Card | undefined;
  initial: Score;
  save: (score: Score) => void;
  cancel: () => void;
}) {
  const { virtual } = useGame();
  const [draft, setDraft] = useState(initial);
  const scroll = useRef<ScrollViewInstance>(null);
  const { fontScale } = useWindowDimensions();
  const [showStats, setShowStats] = useState(
    initial.fairway !== undefined ||
      initial.gir !== undefined ||
      ((__DEV__ || virtual) && !!initial.shots?.length) ||
      !!initial.gpsShots?.length,
  );
  return (
    <Sheet
      scrollRef={scroll}
      title={<HoleTitle index={index} selected={selected} />}
      close={cancel}
      footer={
        <View style={fontScale > 1.5 ? styles.group : styles.row}>
          <Tap style={[s.center, { paddingHorizontal: 12 }]} onPress={cancel}>
            <Txt variant="strong" color={c.secondary}>
              Cancel
            </Txt>
          </Tap>
          <View style={fontScale > 1.5 ? undefined : { flex: 1 }}>
            <Button label="Save changes" onPress={() => save(draft)} />
          </View>
        </View>
      }
    >
      {fontScale > 1.5 && <HoleDetails index={index} selected={selected} />}
      <ScoreFields
        scroll={scroll}
        selected={selected}
        index={index}
        score={draft}
        change={setDraft}
        showStats={showStats}
        toggleStats={() => setShowStats((v) => !v)}
      />
    </Sheet>
  );
}

function ScoreFields({
  scroll,
  firstEntry = false,
  selected,
  index,
  score,
  change,
  showStats,
  toggleStats,
}: {
  selected: Card | undefined;
  index: number;
  score: Score;
  firstEntry?: boolean;
  scroll: React.RefObject<ScrollViewInstance | null>;
  change: Change;
  showStats: boolean;
  toggleStats: () => void;
}) {
  const [expanded, setExpanded] = useState<Field | null>(null);
  const revealAccuracy = useRef(false);
  const fieldsTop = useRef(0);
  const reduceMotion = useReducedMotion();
  const { fontScale } = useWindowDimensions();

  const limit = reviewFor(selected, index);
  const par = holesFor(selected)[index]!.par;
  const { virtual } = useGame();
  const review = useShotReview({
    card: selected,
    index,
    shots: __DEV__ || virtual ? score.shots : undefined,
    measured: score.gpsShots,
  });
  const missed =
    score.gir === false ||
    (score.gir === undefined &&
      review.estimates.some(
        (item) => item.field === 'gir' && item.result !== 'Hit' && item.result !== 'Unclear',
      ));
  const accuracy = par === 3 ? (['gir'] as const) : (['fairway', 'gir'] as const);
  const summary = accuracy
    .map((key) => describe(score, key))
    .filter(Boolean)
    .join(' · ');
  return (
    <View
      style={{ gap: 12 }}
      onLayout={(e) => {
        fieldsTop.current = e.nativeEvent.layout.y;
      }}
    >
      {limit && (
        <Txt variant="caption" color={c.lightGold}>
          {reviewNote(limit)}
        </Txt>
      )}
      {limit !== 'scoreOnly' && firstEntry && trackedScore(score, 1) && (
        <View style={{ gap: space.xs }}>
          <Txt variant="caption" color={c.secondary}>
            On green in {score.gpsShots!.length} · GPS estimate
          </Txt>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {[1, 2, 3].map((n) => {
              const value = trackedScore(score, n);
              if (!value) return null;
              const selected = score.strokes === value.strokes && score.putts === n;
              return (
                <Tap
                  key={n}
                  accessibilityLabel={
                    n + (n === 1 ? ' putt, ' : ' putts, ') + value.strokes + ' strokes'
                  }
                  accessibilityState={{ selected }}
                  haptic={!selected}
                  onPress={() => change((old) => trackedScore(old, n) ?? old)}
                  style={{
                    flexGrow: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderBottomWidth: 2,
                    borderColor: selected ? c.gold : c.stroke,
                  }}
                >
                  <Txt variant="strong" color={selected ? c.lightGold : c.pearl}>
                    {n} {n === 1 ? 'putt' : 'putts'} · {value.strokes}
                  </Txt>
                </Tap>
              );
            })}
          </View>
        </View>
      )}
      {(['strokes', 'putts'] as const).map((field) => (
        <NumberPicker
          key={field}
          field={field}
          score={score}
          par={par}
          open={expanded === field}
          toggle={() => setExpanded(expanded === field ? null : field)}
          select={(value) => {
            change((old) => pickScore(old, field, value));
            setExpanded(null);
          }}
        />
      ))}
      <View
        style={s.stats}
        onLayout={(e) => {
          // Reveal both targets on small screens only when the golfer opens them.
          if (!showStats || !revealAccuracy.current) return;
          revealAccuracy.current = false;
          scroll.current?.scrollTo({
            y: fieldsTop.current + e.nativeEvent.layout.y,
            animated: !reduceMotion,
          });
        }}
      >
        <Tap
          style={[styles.between, { flexWrap: 'wrap', rowGap: space.xs }]}
          accessibilityLabel="Hole stats"
          accessibilityValue={needsReview(score) ? { text: 'Review accuracy' } : undefined}
          aria-expanded={showStats}
          accessibilityState={{ expanded: showStats }}
          onPress={() => {
            revealAccuracy.current = !showStats;
            toggleStats();
          }}
        >
          <Txt variant="strong" style={{ maxWidth: '100%' }}>
            {showStats ? 'Accuracy' : par === 3 ? 'Green' : 'Fairway & green'}
          </Txt>
          <View style={[styles.row, { gap: space.xs, flexShrink: 1, marginLeft: 'auto' }]}>
            {!showStats && (
              <Txt
                variant="caption"
                color={summary ? c.lightGold : c.secondary}
                style={{ textAlign: 'right', flexShrink: 1 }}
              >
                {needsReview(score)
                  ? 'Review accuracy'
                  : summary ||
                    (selected &&
                    (((__DEV__ || virtual) && score.shots?.length) || score.gpsShots?.length)
                      ? 'Review shots'
                      : 'Optional')}
              </Txt>
            )}
            {showStats ? (
              <ChevronUp color={c.secondary} size={17} />
            ) : (
              <ChevronDown color={c.secondary} size={17} />
            )}
          </View>
        </Tap>
        {showStats && <ShotResults review={review} entry={{ score, change, firstEntry }} />}
        {showStats && (
          <View
            style={{
              flexDirection: fontScale > 1.5 ? 'column' : 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              justifyContent: 'space-evenly',
              gap: 6,
              paddingTop: 4,
            }}
          >
            {accuracy.map((field) => (
              <OutcomeTarget key={field} field={field} score={score} change={change} />
            ))}
          </View>
        )}
      </View>
      <ShortGameFields
        score={score}
        change={change}
        missed={missed}
        gps={review.gps}
        questions={shotQuestions(review.hints, score)}
      />
    </View>
  );
}

function NumberPicker({
  field,
  score,
  par,
  open,
  toggle,
  select,
}: {
  field: Field;
  score: Score;
  par: number;
  open: boolean;
  toggle: () => void;
  select: (value: number) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const [lineHeight, setLineHeight] = useState(0);
  const strip = useRef<ScrollViewInstance>(null);
  const scrollX = useRef(0);
  const [away, setAway] = useState<'left' | 'right' | null>(null);
  const reduced = useReducedMotion();
  const compact = width < 362;
  const strokes = field === 'strokes';
  const caption = strokes && !open;
  const gap = compact ? 5 : 7;
  const available = Math.min(620, width) - 40;
  // Some text-size settings affect rendered lines independently of the window scale.
  const scale = Math.max(fontScale, lineHeight / 20);
  const row = strokeRow(available, scale, par, score.strokes);
  const cellWidth = Math.max(44, Math.ceil(25 * scale) + 4);
  const capacity = Math.max(1, Math.floor((available + gap) / (cellWidth + gap)));
  const columns = capacity >= 5 ? 5 : Math.min(3, capacity);
  const max = strokes ? maxStrokes : score.strokes;
  const choices =
    strokes || open
      ? Array.from({ length: strokes ? max : max + 1 }, (_, i) => (strokes ? i + 1 : i))
      : quickPutts(score.putts);
  const Arrow = open ? ChevronUp : ChevronDown;
  function reveal(value: number, animated: boolean) {
    const { offset } = strokeRow(available, scale, par, value);
    strip.current?.scrollTo({ x: offset, animated: animated && !reduced });
    scrollX.current = offset;
    setAway(null);
  }
  function outside(value: number) {
    const left = (value - 1) * row.step + row.inset - scrollX.current;
    if (left < -1) return 'left';
    return left + row.step - row.gap > available + 1 ? 'right' : null;
  }
  function choice(col: number, value: number | undefined) {
    if (value === undefined) return <View key={col} style={{ flex: 1 }} />;
    const picked = value === score[field];
    const disabled = value > max || (!picked && pickScore(score, field, value) === score);
    const label = strokes
      ? `${value} ${value === 1 ? 'stroke' : 'strokes'}, ${resultName(value, par)}`
      : `${value} ${value === 1 ? 'putt' : 'putts'}`;
    return (
      <Tap
        key={col}
        disabled={disabled}
        haptic={!picked && !disabled}
        accessibilityLabel={label}
        accessibilityState={{ selected: picked, disabled }}
        style={[
          s.choice,
          caption
            ? { width: row.step - row.gap, minHeight: compact ? 70 : 76, ...webSnap.item }
            : { flex: 1 },
          picked && !strokes && s.putt,
        ]}
        onPress={() => {
          if (caption) {
            if (outside(value)) reveal(value, true);
            else setAway(null);
          }
          select(value);
        }}
      >
        {picked && strokes && <Gold />}
        {caption ? (
          <ScoreMark strokes={value} par={par} scale={scale} quick selected={picked} />
        ) : (
          <Txt
            variant="number"
            color={picked ? (strokes ? c.navy : c.lightGold) : c.pearl}
            style={{ fontSize: 19 }}
          >
            {value}
          </Txt>
        )}
        {caption && (
          <Txt
            variant="caption"
            color={picked ? c.navy : c.secondary}
            style={{ textAlign: 'center', letterSpacing: -0.3 }}
          >
            {resultName(value, par, true)}
          </Txt>
        )}
      </Tap>
    );
  }
  return (
    <View style={{ gap: 3 }}>
      <View style={[styles.between, { minHeight: 44, flexWrap: 'wrap', rowGap: 0 }]}>
        <Txt
          variant="strong"
          style={{ lineHeight: 20 }}
          onLayout={(e) => setLineHeight(e.nativeEvent.layout.height)}
        >
          {strokes ? 'Strokes' : 'Putts'}
        </Txt>
        {caption && away && (
          <Tap
            accessibilityLabel={
              'Show selected score, ' +
              score.strokes +
              (score.strokes === 1 ? ' stroke' : ' strokes')
            }
            accessibilityHint={resultName(score.strokes, par)}
            onPress={() => reveal(score.strokes, true)}
            style={[styles.row, { gap: space.xs, justifyContent: 'center' }]}
          >
            {away === 'left' && <ChevronLeft color={c.lightGold} size={15} />}
            <Txt variant="caption" color={c.lightGold}>
              {score.strokes}
              {available / scale >= 260 && ' · ' + resultName(score.strokes, par, true)}
            </Txt>
            {away === 'right' && <ChevronRight color={c.lightGold} size={15} />}
          </Tap>
        )}
        {strokes || max > 4 ? (
          <Tap
            style={[styles.row, { gap: 3, marginLeft: 'auto', maxWidth: '100%' }]}
            aria-expanded={open}
            accessibilityState={{ expanded: open }}
            onPress={toggle}
          >
            <Txt variant="caption" color={c.lightGold} style={{ flexShrink: 1 }}>
              {open ? 'Quick picks' : strokes ? 'All scores' : 'All putts'}
            </Txt>
            <Arrow size={15} color={c.lightGold} />
          </Tap>
        ) : null}
      </View>
      {caption ? (
        <ScrollView
          ref={strip}
          horizontal
          directionalLockEnabled
          decelerationRate="fast"
          snapToInterval={row.step}
          showsHorizontalScrollIndicator={false}
          style={webSnap.strip}
          contentContainerStyle={{ gap: row.gap, paddingHorizontal: row.inset }}
          onContentSizeChange={() => reveal(score.strokes, false)}
          scrollEventThrottle={64}
          onScroll={(event) => {
            scrollX.current = event.nativeEvent.contentOffset.x;
            setAway(outside(score.strokes));
          }}
        >
          {choices.map((value) => choice(value, value))}
        </ScrollView>
      ) : (
        <View style={{ gap: 6 }}>
          {Array.from({ length: Math.ceil(choices.length / columns) }, (_, row) => (
            <View key={row} style={[styles.row, { gap, alignItems: 'stretch' }]}>
              {Array.from({ length: columns }, (_, col) =>
                choice(col, choices[columns * row + col]),
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// React Native Web leaves interval snapping to CSS.
const webSnap =
  Platform.OS === 'web'
    ? {
        strip: { scrollSnapType: 'x mandatory' } as ViewStyle,
        item: { scrollSnapAlign: 'center' } as ViewStyle,
      }
    : {};

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  previous: {
    width: 48,
    minHeight: 46,
    backgroundColor: c.elevated,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    height: 19,
    width: 19,
    borderWidth: 1.5,
    borderColor: '#8295A4',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, borderRadius: 3, height: 3 },
  choice: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 5,
    backgroundColor: c.elevated,
    borderRadius: radius.medium,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  putt: { backgroundColor: '#322E25', borderColor: c.gold },
  stats: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: c.stroke,
    marginTop: 5,
    paddingVertical: 2,
  },
});

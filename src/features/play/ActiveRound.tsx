import { reviewFor, reviewNote } from './mapReview';
import { ShotPlans } from './ShotPlans';
import { SimulationPanel, MissOptions } from './SimulationPanel';
import { virtualLanding, type Signal, type Miss } from './simulation';
import { ClubInsight } from './ClubInsight';
import { HoleTools } from './HoleTools';
import { useFlaggedHole } from './useFlaggedHole';
import { discardRound } from '@/services/progress';
import { HazardDistances } from './HazardDistances';
import { nextGpsStroke } from './gpsShots';
import { GreenView, GreenInfo } from './GreenView';
import { demoGreen, greenTapAction, targetOnGreen } from './greenDistance';
import { starterBag, carryDifference, closestCarry, recommendClub, type Club } from './bag';
import { ConditionsProvider, usePlayingDistance, AdjustmentSummary } from './PlayingConditions';
import { mapHoles, toGround } from '@/features/terrain/land';
import { Explorer } from '@/features/terrain/Explorer';
import { PinDistances } from '@/features/terrain/PinDistances';
import { router, useLocalSearchParams } from 'expo-router';
import { useLayoutEffect, useState, useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Button, Divider, Metric, Screen, Tap, Txt, feedback, styles } from '@/ui/components';
import { ChevronLeft, Check, ChevronDown, LocateFixed, Info } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c } from '@/ui/theme';
import { CourseView } from './CourseView';
import { HolePicker, RoundTotal, HoleArrows } from './HoleNavigation';
import { RoundPanel } from './RoundPanel';
import { confirmScore } from './scoreReview';
import { ScoreEntry, Correction } from './ScoreEntry';
import { ShotReadings } from './ShotReadings';
import { Scorecard } from './Scorecard';
import {
  courseIndex,
  roundMode,
  isScored,
  roundLabel,
  courseFor,
  jumpToHole,
  canChooseEleven,
  chooseEleven,
  editHole,
  correctScore,
  demoShot,
  shotEnd,
  type InProgress,
  type DemoShot,
} from './golf';
import { cardSummary, createScoreNavigation, resultName } from './scoring';
import { Caddie } from './Caddie';
import { forecast } from './forecast';
import type { Target } from './accuracy';
import { missColor } from './Tracer';
import { CaddieBag } from '@/ui/Brand';
import { holesFor, nineAt, teeLabel } from './yardages';
import { YardageGuide } from './YardageGuide';
import {
  clubTarget,
  defaultTarget,
  distance,
  maxBeyondCenter,
  roundViewport,
  shotDistances,
  tee,
  type Point,
} from './geometry';

type Move = { slot: number; destination: 'score' | 'review' | null; confirm?: boolean };
type Menu =
  | 'holes'
  | 'scoreHoles'
  | 'leaveShot'
  | 'landing'
  | 'pin'
  | 'gps'
  | 'clubs'
  | 'score'
  | 'review'
  | 'card'
  | 'discard'
  | 'simulation'
  | 'tracking'
  | 'info'
  | 'yards'
  | 'caddie'
  | null;
function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
type RoundView = 'scores' | '3D' | '2D';

export default function ActiveRound() {
  return <RoundGame />;
}
export function RoundGame({
  onLeave = leave,
  onFinish,
}: {
  onLeave?: () => void;
  onFinish?: () => void;
}) {
  const { data, virtual } = useGame();
  const { entry } = useLocalSearchParams<{ entry?: string }>();
  // Direct score entry needs neither the terrain renderer nor the course forecast.
  const [view, setView] = useState<RoundView>(
    entry === 'scores' ? 'scores' : data.batterySaver || data.active?.tournament ? '2D' : '3D',
  );
  if (!data.active)
    return (
      <Screen title="Play" demo={false}>
        <Button label="Round setup" onPress={() => router.replace('/play')} />
      </Screen>
    );
  const r = data.active;
  return (
    <ConditionsProvider
      key={r.id}
      area={
        !virtual && !r.tournament && r.card && view !== 'scores'
          ? mapHoles(r.card)[0]!.land.area
          : undefined
      }
    >
      <HoleView exit={onLeave} onFinish={onFinish} view={view} setView={setView} round={r} />
    </ConditionsProvider>
  );
}

function HoleView({
  exit,
  onFinish,
  round,
  view,
  setView,
}: {
  exit: () => void;
  onFinish?: () => void;
  round: InProgress;
  view: RoundView;
  setView: (view: RoundView) => void;
}) {
  const { virtual, update, commit, data, finishRound, saveError, gpsRound, setGpsRound } =
    useGame();
  const review = reviewFor(round.card, courseIndex(round, round.index));
  const startInScoring = view === 'scores' || review === 'scoreOnly';
  const [menu, setMenu] = useState<Menu>(startInScoring ? 'score' : null);
  const [navigation] = useState(createScoreNavigation);
  useLayoutEffect(() => {
    navigation.presented(performance.now());
  }, [navigation, round.index, menu]);
  const [completion, setCompletion] = useState<'idle' | 'saving' | 'failed'>('idle');
  const saving = completion === 'saving';
  const [discard, setDiscard] = useState<'idle' | 'saving' | 'failed'>('idle');
  async function complete() {
    if (saving || saveError || !navigation.canFinish(performance.now())) return;
    setCompletion('saving');
    if (await finishRound(round.id)) {
      feedback('success');
      if (onFinish) {
        onFinish();
        return;
      }
      router.replace({ pathname: '/scorecard', params: { id: round.id, summary: '1' } });
    } else {
      setCompletion('failed');
    }
  }
  const { width, height, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const viewport = roundViewport(height, bottom, fontScale);
  const compact = width < 390 || fontScale > 1.08;
  const { index: slot, scores } = round;
  const index = courseIndex(round, slot);
  const holes = holesFor(round.card);
  const { yards, par } = holes[index]!;
  const short = index === 10 && round.card?.short11;
  const nine = nineAt(round.card, index);
  const stacked = width < 350 || fontScale > 1.1;
  const headline =
    compact && round.card && (!nine || stacked)
      ? `${yards} yd`
      : `Par ${par}` + (round.card ? ` · ${yards} yd` : '');
  const teeText = nine
    ? (stacked ? 'Par ' + par + '\n' : '') +
      nine +
      (index >= 9 ? ' ' + (index - 8) : '') +
      (compact ? '' : ' · ' + round.card?.tee)
    : compact && round.card
      ? `Par ${par} · ${round.card.tee}` + (short ? ' · Short' : '')
      : round.card && index !== 10
        ? round.card.tee + ' tees'
        : teeLabel(round.card);
  const current = scores[slot]!;
  const gpsCount = nextGpsStroke(current.gpsShots ?? []) - 1;
  const testing = (virtual || __DEV__) && roundMode(round, true) === 'test';
  const shots = testing ? (current.shots ?? []) : [];
  const completedShots = gpsCount || shots.length;
  const lastShot = shots.at(-1);
  const ball = useMemo(() => (lastShot ? shotEnd(lastShot) : tee), [lastShot]);
  const flag = round.flags?.[slot];
  const pin = flag ?? { x: 0, y: yards };
  const base = mapHoles(round.card)[index]!;
  const hole = useFlaggedHole(base, flag, yards);
  const beyond = round.card ? maxBeyondCenter : 0;
  const [gps, showGps] = useState(
    view !== 'scores' && !testing && !!round.card && gpsRound === round.id,
  );
  const [miss, setMiss] = useState<Miss>('On line');
  const [signal, setSignal] = useState<Signal>('Ready');
  const [tracking, setTracking] = useState(false);
  const [pending, setPending] = useState<Move | null>(null);
  function setGps(enabled: boolean) {
    setTracking(false);
    showGps(enabled);
    setGpsRound(enabled ? round.id : null);
  }
  const continuous = data.keepScoreOpen ?? view === 'scores';
  const showStats = data.showHoleStats ?? view !== 'scores';
  const [editing, setEditing] = useState<number | null>(null);
  const bag = data.bag ?? (testing ? golfer.clubs : starterBag);
  const suggested = recommendClub(bag, distance(ball, pin));
  const initialTarget = () => defaultTarget(ball, pin, suggested.yards, par, completedShots);
  const [selection, setSelection] = useState<Club | null>(null);
  const [target, setTarget] = useState(initialTarget);
  const cursor = [index, shots.length, completedShots, yards].join('-');
  const [showTraces, toggleTraces] = useState(true);
  const [focus, setFocus] = useState<Target | null>(null);
  const kind = focus ?? (par === 3 || completedShots ? 'gir' : 'fairway');
  const model = useMemo(
    () => (startInScoring || gps || round.tournament ? null : forecast(data.rounds, round, kind)),
    [startInScoring, gps, data.rounds, round, kind],
  );
  const traces = { enabled: showTraces && !!round.card, miss: model?.miss?.direction };
  const [lastCursor, setLastCursor] = useState(cursor);
  const [lastBag, setLastBag] = useState(bag);
  if (lastCursor !== cursor) {
    setLastCursor(cursor);
    setLastBag(bag);
    setFocus(null);
    setSelection(null);
    setTarget(initialTarget());
  } else if (bag !== lastBag) {
    // Saving a carry from the landing sheet should keep the spot under the ring.
    setLastBag(bag);
    setSelection(null);
  }
  const tally = cardSummary(round, true);
  const previous = scores[slot - 1];
  const { shot, left, direct } = shotDistances(ball, target, pin);
  const green = round.card
    ? { ...demoGreen(hole, ball, yards), flag: flag ? direct : undefined }
    : { center: direct };
  function setFlag(point?: Point) {
    if (distance(pin, target) < 0.01) setTarget(point ?? { x: 0, y: yards });
    update((d) => {
      if (!d.active || d.active.id !== round.id || d.active.index !== slot) return d;
      const flags = { ...d.active.flags };
      if (point) flags[slot] = point;
      else delete flags[slot];
      return { ...d, active: { ...d.active, flags } };
    });
  }
  const origin = round.card ? toGround(hole, ball, yards) : undefined;
  const estimate = usePlayingDistance(hole.land, origin, toGround(hole, target, yards), shot);
  const carryTarget = estimate?.adjusted ?? shot;
  const match = closestCarry(bag, carryTarget);
  const club = selection ?? match ?? suggested;
  function aim(point: Point) {
    setTarget(point);
    // An explicitly selected club with no carry needs manual aiming.
    if (selection && selection.yards !== null) setSelection(null);
  }
  const inspectPin = () => setMenu('pin');
  const greenAction =
    flag && completedShots
      ? distance(target, pin) < 0.01
        ? 'hold'
        : 'center'
      : greenTapAction(completedShots, target, yards);
  const selectGreen =
    greenAction === 'inspect'
      ? undefined
      : () => {
          if (greenAction === 'hold') return;
          feedback();
          aim(pin);
        };
  // Only snap deliberate taps. Dragging and five-yard adjustments stay precise.
  function tapMap(point: Point) {
    if (selectGreen && targetOnGreen(round.card ? hole : undefined, point, yards))
      return selectGreen();
    if (distance(point, target) > 0.01) feedback();
    aim(point);
  }
  function resetAim() {
    setSelection(club);
    setTarget(clubTarget(ball, pin, club.yards));
  }
  const inspectTarget = () =>
    setMenu(targetOnGreen(round.card ? hole : undefined, target, yards) ? 'pin' : 'landing');
  const close = () => {
    setMenu(null);
  };
  function navigate(move: Move) {
    if (move.slot !== slot) setTracking(false);
    update((d) =>
      d.active?.id === round.id && d.active.index === slot
        ? {
            ...d,
            active: jumpToHole(
              move.confirm ? confirmScore(d.active, testing) : d.active,
              move.slot,
            ),
          }
        : d,
    );
    if (move.destination) setMenu(move.destination);
    else close();
  }
  function requestMove(move: Move) {
    if (tracking && move.slot !== slot) {
      setPending(move);
      setMenu('leaveShot');
    } else navigate(move);
  }
  function step(next: number | null, confirm: boolean) {
    if (!navigation.begin(confirm ? 1 : -1, performance.now())) return;
    requestMove({
      slot: next ?? slot,
      destination: next === null ? 'review' : continuous ? 'score' : null,
      confirm,
    });
  }
  function editBag() {
    close();
    router.push('/bag');
  }
  function saveShots(next: DemoShot[]) {
    setMiss('On line');
    if (!testing) return;
    update((d) =>
      d.active?.id === round.id &&
      d.active.index === slot &&
      (d.active.scores[slot]?.shots?.length ?? 0) === shots.length
        ? { ...d, active: editHole({ ...d.active, testMode: true }, { shots: next }) }
        : d,
    );
    close();
  }
  function editSlot(i: number) {
    if (isScored(round, i)) setEditing(i);
    else requestMove({ slot: i, destination: 'score' });
  }
  const scoreAction =
    tally.count === round.length ? (
      <Button label="Review scorecard" onPress={() => setMenu('review')} />
    ) : (
      <Button label={'Score hole ' + (index + 1)} onPress={() => setMenu('score')} />
    );
  const discardAction = (
    <Tap
      style={{ alignItems: 'center', justifyContent: 'center' }}
      onPress={() => {
        setDiscard('idle');
        setMenu('discard');
      }}
    >
      <Txt variant="caption" color={c.danger}>
        Discard round
      </Txt>
    </Tap>
  );
  return (
    <View style={styles.screen}>
      {startInScoring ? (
        !menu &&
        editing === null && (
          <Screen
            back={exit}
            title="Scorecard"
            compactTitle="Scorecard"
            demo={false}
            subtitle={
              (round.card ? courseFor(round.card).name : 'Original demo') +
              ' · ' +
              roundLabel(round)
            }
          >
            {review === 'scoreOnly' && <Txt color={c.lightGold}>{reviewNote(review)}</Txt>}
            {scoreAction}
            <Scorecard round={round} onEdit={editSlot} inProgress />
            {discardAction}
          </Screen>
        )
      ) : gps ? (
        <GreenView
          key={index}
          base={base}
          setFlag={setFlag}
          round={round}
          hole={hole}
          paused={menu !== null || editing !== null}
          flat={!!round.tournament || view === '2D'}
          switchView={() => setView(view === '2D' ? '3D' : '2D')}
          onTracking={setTracking}
          stop={() => setGps(false)}
          score={() => setMenu('score')}
        />
      ) : round.tournament ? (
        <View style={[styles.content, { flex: 1, justifyContent: 'center', gap: 16 }]}>
          <Txt variant="heading">Tournament mode</Txt>
          <Txt color={c.secondary}>GPS is off. Check local rules before measuring distances.</Txt>
          <Button label="Start GPS" secondary onPress={() => setMenu('gps')} />
          <Button label="Score" onPress={() => setMenu('score')} />
        </View>
      ) : view === '3D' ? (
        <Explorer
          hole={hole}
          index={index}
          top={top}
          exit={() => setView('2D')}
          play={{
            traces,
            pin,
            club: club.name,
            ball,
            target,
            yards,
            beyond,
            aim,
            tapMap,
            selectGreen,
            inspectPin,
            inspectTarget,
          }}
        />
      ) : (
        <CourseView
          viewport={viewport}
          club={club.name}
          traces={traces}
          onExplore={() => setView('3D')}
          top={top}
          ball={ball}
          pin={pin}
          yards={yards}
          beyond={beyond}
          target={target}
          onTarget={aim}
          tapMap={tapMap}
          selectGreen={selectGreen}
          inspectPin={inspectPin}
          inspectTarget={inspectTarget}
          carry={club.yards}
          hole={hole}
          onReset={() => {
            setSelection(null);
            setTarget(initialTarget());
          }}
        />
      )}
      {!startInScoring && (
        <>
          <View style={[styles.row, s.header, { top: Math.max(10, top), gap: compact ? 4 : 9 }]}>
            <Tap accessibilityLabel="Leave and save progress" onPress={exit} style={s.back}>
              <ChevronLeft color={c.pearl} size={26} />
            </Tap>
            <Tap
              style={[styles.row, { gap: 2 }]}
              accessibilityLabel="Change hole"
              accessibilityValue={{ text: (nine ? nine + ', ' : '') + 'Hole ' + (index + 1) }}
              onPress={() => setMenu('holes')}
            >
              <Txt
                variant="title"
                maxFontSizeMultiplier={1.18}
                style={{ fontSize: compact ? 22 : 29, marginTop: -4 }}
              >
                Hole {index + 1}
              </Txt>
              <ChevronDown size={15} color={c.lightGold} />
            </Tap>
            <View style={s.divider} />
            <Tap
              style={{ flex: 1, justifyContent: 'center' }}
              accessibilityLabel="Hole yardages"
              accessibilityValue={{
                text: round.card
                  ? `Par ${par}, ${round.card.tee} tees, ${yards} yards`
                  : `Original demo, par ${par}`,
              }}
              onPress={() => setMenu(round.card ? 'yards' : 'info')}
            >
              <Txt
                variant="strong"
                maxFontSizeMultiplier={1.18}
                style={{ fontSize: compact ? 13 : 15, maxWidth: '100%' }}
              >
                {headline}
              </Txt>
              <Txt
                variant="caption"
                color={c.lightGold}
                maxFontSizeMultiplier={1.12}
                style={{ fontSize: compact ? 11 : 12 }}
              >
                {teeText}
              </Txt>
            </Tap>
            <RoundTotal tally={tally} card={() => setMenu('card')} />
          </View>
          <View
            pointerEvents="box-none"
            style={[
              styles.row,
              s.shortcuts,
              { top: Math.max(10, top) + 46 },
              width < 360 && { left: 6, gap: 4 },
            ]}
          >
            <HoleArrows round={round} select={(slot) => requestMove({ slot, destination: null })} />
            {gps && (
              <Tap
                accessibilityLabel="About GPS distances"
                style={[styles.row, s.about, { marginLeft: 'auto' }]}
                onPress={() => setMenu('gps')}
              >
                <LocateFixed size={21} color={c.lightGold} />
              </Tap>
            )}
            {virtual && (
              <Tap
                style={[s.about, { marginLeft: 'auto', minWidth: 60, paddingHorizontal: 5 }]}
                accessibilityLabel="Virtual GPS"
                onPress={() => setMenu('simulation')}
              >
                <Txt variant="caption" maxFontSizeMultiplier={1.12} color={c.lightGold}>
                  {signal === 'Ready' ? 'Virtual' : signal}
                </Txt>
              </Tap>
            )}
            {!round.tournament && !gps && !testing && round.card && (
              <Tap
                accessibilityLabel="About map yardages"
                onPress={() => setMenu('info')}
                style={[s.about, width < 360 && { paddingHorizontal: 0, width: 44 }]}
              >
                <Txt
                  variant="caption"
                  style={width < 360 && { fontSize: 11, textAlign: 'center' }}
                  color={c.lightGold}
                  maxFontSizeMultiplier={1.15}
                >
                  Tee plan
                </Txt>
              </Tap>
            )}
          </View>
        </>
      )}
      {(menu === 'holes' || menu === 'scoreHoles') && (
        <HolePicker
          round={round}
          close={() => setMenu(menu === 'scoreHoles' ? 'score' : null)}
          select={(slot) =>
            requestMove({ slot, destination: menu === 'scoreHoles' ? 'score' : null })
          }
        />
      )}
      {menu === 'leaveShot' && pending && (
        <Sheet title="Leave this GPS shot?" close={close}>
          <Txt>
            Switching holes clears the start of your unfinished shot. Saved shots and scores stay on
            hole {index + 1}.
          </Txt>
          <Button label="Stay on this hole" onPress={close} />
          <Button
            label={'Switch to hole ' + (courseIndex(round, pending.slot) + 1)}
            secondary
            onPress={() => navigate(pending)}
          />
        </Sheet>
      )}
      {!startInScoring && !round.tournament && !gps && !testing && round.card && (
        <Tap
          accessibilityLabel="GPS distances"
          style={[styles.row, s.gps, { top: Math.max(10, top) + 46 }]}
          onPress={() => setMenu('gps')}
        >
          {width >= 390 && <LocateFixed size={17} color={c.lightGold} />}
          <Txt variant="caption" maxFontSizeMultiplier={1.18} color={c.pearl}>
            GPS
          </Txt>
        </Tap>
      )}
      {!testing && menu === 'gps' && (
        <GreenInfo
          active={gps}
          close={close}
          start={() => {
            close();
            setGps(true);
          }}
        />
      )}
      {model && round.card && (
        <Tap
          accessibilityLabel="Caddie and tracers"
          accessibilityValue={{
            text:
              model.hitChance === null
                ? 'More results needed'
                : model.hitChance +
                  ' percent ' +
                  (kind === 'fairway' ? 'fairway' : 'green') +
                  ' estimate',
          }}
          style={{
            position: 'absolute',
            top: Math.max(10, top) + 46,
            right: virtual ? 91 : width >= 390 ? 98 : 78,
            backgroundColor: c.overlay,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: '#FFFFFF55',
            justifyContent: 'center',
            alignItems: 'center',
            maxWidth: width < 360 ? 54 : 68,
            paddingHorizontal: 4,
          }}
          onPress={() => setMenu('caddie')}
        >
          <CaddieBag color={showTraces ? c.lightGold : c.pearl} />
          {model.miss && (
            <Txt
              variant="caption"
              maxFontSizeMultiplier={1.1}
              color={missColor}
              style={{ fontSize: 11 }}
            >
              {model.miss.direction}
            </Txt>
          )}
        </Tap>
      )}
      {model && menu === 'caddie' && (
        <Caddie
          model={model}
          par={par}
          index={index}
          close={close}
          select={setFocus}
          enabled={showTraces}
          toggle={() => toggleTraces((v) => !v)}
        >
          {round.card && (
            <ShotPlans
              setup={{ hole, yards, ball, target, pin, bag }}
              demo={testing && !data.bag}
              aim={(point) => {
                setSelection(null);
                aim(point);
                close();
              }}
            />
          )}
        </Caddie>
      )}
      {!startInScoring && !round.tournament && !gps && (
        <RoundPanel
          recap={
            previous && isScored(round, slot - 1)
              ? {
                  last: `Hole ${index} · ${resultName(previous.strokes, holes[index - 1]!.par, true)}`,
                  edit: () => setEditing(slot - 1),
                  card: () => setMenu('card'),
                }
              : undefined
          }
          club={club}
          demoBag={testing && !data.bag}
          match={match}
          estimate={estimate}
          shot={shot}
          left={left}
          green={green}
          inspectPin={inspectPin}
          select={() => setMenu('clubs')}
          score={() => setMenu('score')}
          track={
            testing
              ? () => {
                  setMiss('On line');
                  setMenu(signal === 'Ready' ? 'tracking' : 'simulation');
                }
              : undefined
          }
          card={round.card}
          index={index}
        />
      )}
      {menu === 'landing' && (
        <Sheet title="Landing zone" close={close}>
          <Txt variant="caption" color={c.secondary} style={{ textAlign: 'center' }}>
            {shots.length ? 'From demo ball' : 'From tee · Map estimate'}
          </Txt>
          <View style={styles.metrics}>
            <Metric label="To target" value={shot + ' yd'} accent />
            <Divider />
            <Metric label={flag ? 'Left to flag' : 'Left to center'} value={left + ' yd'} />
          </View>
          <AdjustmentSummary estimate={estimate} />
          {origin && (
            <HazardDistances hole={hole} from={origin} to={toGround(hole, target, yards)} />
          )}
          <ClubInsight yards={carryTarget} />
          {match ? (
            <>
              <View style={{ gap: 4, alignItems: 'center' }}>
                <Txt variant="caption" color={c.secondary}>
                  {data.bag ? 'Closest carry in my bag' : 'Closest demo carry'}
                </Txt>
                <Txt variant="heading" style={{ textAlign: 'center' }}>
                  {match.name} · {match.yards} yd
                </Txt>
                <Txt variant="strong" color={c.lightGold}>
                  {carryDifference(match.yards, carryTarget)}
                </Txt>
              </View>
              {club.name !== match.name && (
                <>
                  <Txt variant="caption" color={c.secondary}>
                    Selected · {club.name}
                  </Txt>
                  <Button
                    label={'Use ' + match.name}
                    onPress={() => {
                      setSelection(null);
                      close();
                    }}
                  />
                </>
              )}
            </>
          ) : shot ? (
            <>
              <Txt>{club.name} · Manual aim</Txt>
              <Txt variant="caption" color={c.secondary}>
                Add carry distances to get a club suggestion for this target.
              </Txt>
              {!virtual && <Button label="Edit bag" secondary onPress={editBag} />}
            </>
          ) : (
            <Txt>Move the target away from the ball to compare clubs.</Txt>
          )}
        </Sheet>
      )}
      {menu === 'pin' && (
        <Sheet title={'Hole ' + (index + 1) + ' · Green'} close={close}>
          <HoleTools card={round.card} index={index} hole={hole} setFlag={setFlag}>
            <PinDistances
              from={origin}
              source={shots.length || !round.card ? 'Ball' : 'Tee'}
              hole={hole}
              yards={green}
              legs={{ shot, left }}
            >
              <Button
                label="Aim at pin"
                onPress={() => {
                  aim(pin);
                  close();
                }}
              />
              {club.yards !== null && (
                <Button
                  label={'Reset to ' + club.name}
                  secondary
                  onPress={() => {
                    resetAim();
                    close();
                  }}
                />
              )}
            </PinDistances>
            {origin && <HazardDistances hole={hole} from={origin} to={hole.pin} />}
          </HoleTools>
        </Sheet>
      )}
      {menu === 'clubs' && (
        <Sheet title="Select club" close={close}>
          <View style={styles.between}>
            <Txt variant="caption" color={c.secondary}>
              {!testing || data.bag ? 'My carry' : 'Demo carry'} · yd
            </Txt>
            {!virtual && (
              <Tap style={{ justifyContent: 'center' }} onPress={editBag}>
                <Txt variant="strong" color={c.lightGold}>
                  Edit bag
                </Txt>
              </Tap>
            )}
          </View>
          {bag.map((item) => (
            <Tap
              key={item.name}
              haptic={item.name !== club.name}
              style={styles.between}
              accessibilityState={{ selected: item.name === club.name }}
              onPress={() => {
                setSelection(item);
                if (left && item.yards !== null) setTarget(clubTarget(ball, pin, item.yards));
                close();
              }}
            >
              <Txt
                variant="strong"
                color={item.name === club.name ? c.gold : c.pearl}
                style={{ flex: 1 }}
              >
                {item.name}
              </Txt>
              <Txt variant="strong">{item.yards === null ? 'Manual aim' : item.yards + ' yd'}</Txt>
              {item.name === club.name && <Check size={17} color={c.gold} />}
            </Tap>
          ))}
        </Sheet>
      )}
      {menu === 'yards' && round.card && (
        <Sheet
          title="Course yardages"
          close={close}
          footer={<Button label="Done" onPress={close} />}
        >
          {testing && !gps && (
            <Tap style={styles.row} onPress={() => setMenu('info')}>
              <Info size={18} color={c.lightGold} />
              <Txt variant="strong" color={c.lightGold}>
                About map yardages
              </Txt>
            </Tap>
          )}
          <YardageGuide
            card={round.card}
            count={round.length}
            startHole={round.startHole}
            chooseShort={
              canChooseEleven(round)
                ? (short11) =>
                    update((d) =>
                      d.active?.id === round.id
                        ? { ...d, active: chooseEleven(d.active, short11) }
                        : d,
                    )
                : undefined
            }
          />
        </Sheet>
      )}
      {menu === 'info' && (
        <Sheet title="Map yardages" close={close}>
          <Txt>
            {selectGreen
              ? 'Tap the green or flag to aim at the flag. Tap the yardage below the map for distances.'
              : 'Tap the flag for front, center and back.'}{' '}
            Open yardages to place your flag. Check the daily pin on the course.
          </Txt>
          <Txt>
            Tap to plan a layup or drag the ring in 2D. The club follows the closest carry in your
            bag. Use Score for strokes, putts and optional accuracy.
          </Txt>
          <Txt color={c.secondary}>
            {round.card
              ? testing
                ? 'Map distances start at the tee or your last demo shot.'
                : 'Map distances start at the selected tee. Start GPS for estimates from your position and to track shots.'
              : 'This older round uses the original demo layout.'}
          </Txt>
          {testing && (
            <Txt color={c.secondary}>
              Demo shots move a simulated ball. Test scores stay out of your personal stats.
            </Txt>
          )}
          <Button label="Back to the hole" onPress={close} />
        </Sheet>
      )}
      {virtual && menu === 'simulation' && origin && (
        <SimulationPanel
          hole={hole}
          origin={origin}
          signal={signal}
          setSignal={setSignal}
          close={close}
        />
      )}
      {testing && menu === 'tracking' && (
        <Sheet title={virtual ? 'Virtual shot' : 'Track a demo shot'} close={close}>
          {virtual && (
            <MissOptions
              selected={miss}
              choose={setMiss}
              target={target}
              yards={yards}
              ball={ball}
            />
          )}

          <Txt variant="heading">
            {club.name} · {shot} yd
          </Txt>
          <Txt>Mark each landing in order, starting at the tee. Your score stays separate.</Txt>
          <ShotReadings
            card={round.card}
            index={index}
            shots={
              shot
                ? [
                    ...shots,
                    demoShot(
                      club.name,
                      virtual ? virtualLanding(target, miss, yards) : target,
                      yards,
                    ),
                  ]
                : shots
            }
          />
          {shots.map((item, i) => (
            <View style={styles.between} key={i}>
              <Txt variant="caption">
                {i + 1}. {item.club}
              </Txt>
              <Txt variant="caption">
                {Math.round(distance(i ? shotEnd(shots[i - 1]!) : tee, shotEnd(item)))} yd
              </Txt>
            </View>
          ))}
          <Button
            label={virtual ? 'Play shot' : 'Save demo shot'}
            disabled={
              !shot || (virtual && distance(ball, virtualLanding(target, miss, yards)) < 0.5)
            }
            onPress={() =>
              saveShots([
                ...shots,
                demoShot(club.name, virtual ? virtualLanding(target, miss, yards) : target, yards),
              ])
            }
          />
          {shots.length > 0 && (
            <Button
              secondary
              label="Undo last shot"
              onPress={() => saveShots(shots.slice(0, -1))}
            />
          )}
        </Sheet>
      )}
      {menu === 'score' && (
        <ScoreEntry
          scoresOnly={startInScoring}
          round={round}
          step={step}
          close={close}
          changeHole={() => setMenu('scoreHoles')}
          card={() => setMenu('card')}
          continuous={continuous}
          toggleContinuous={() => update((d) => ({ ...d, keepScoreOpen: !continuous }))}
          showStats={showStats}
          toggleStats={() => update((d) => ({ ...d, showHoleStats: !showStats }))}
        />
      )}
      {editing !== null ? (
        <Correction
          selected={round.card}
          index={courseIndex(round, editing)}
          initial={scores[editing]!}
          cancel={() => setEditing(null)}
          save={(score) => {
            update((d) =>
              d.active?.id === round.id
                ? { ...d, active: correctScore(d.active, editing, score) }
                : d,
            );
            setEditing(null);
          }}
        />
      ) : (
        (menu === 'review' || menu === 'card') && (
          <Sheet
            title={menu === 'review' ? 'Review round' : 'Scorecard'}
            busy={saving}
            close={() => {
              setCompletion('idle');
              close();
            }}
            footer={
              menu === 'review' ? (
                <View style={styles.group}>
                  {completion === 'failed' && !saveError && (
                    <Txt accessibilityRole="alert" color={c.danger}>
                      Couldn’t save this round. Your scores are still here.
                    </Txt>
                  )}
                  <Button
                    label={
                      saving
                        ? 'Saving…'
                        : completion === 'failed' && !saveError
                          ? 'Retry save'
                          : 'Finish & save'
                    }
                    disabled={saving || saveError}
                    onPress={complete}
                  />
                </View>
              ) : (
                scoreAction
              )
            }
          >
            <Scorecard round={round} onEdit={editSlot} inProgress={menu === 'card'} />
            {menu === 'review' ? (
              <Button label="Edit scores" secondary onPress={() => setMenu('score')} />
            ) : (
              discardAction
            )}
          </Sheet>
        )
      )}
      {menu === 'discard' && (
        <Sheet title="Discard round?" busy={discard === 'saving'} close={close}>
          <Txt>
            This will remove the current round and its shots. Your finished rounds will stay in
            history.
          </Txt>
          {discard === 'failed' && (
            <Txt accessibilityRole="alert" color={c.danger}>
              Couldn’t discard. Your round is still open.
            </Txt>
          )}
          <Button disabled={discard === 'saving'} label="Keep playing" onPress={close} />
          <Button
            disabled={discard === 'saving'}
            label={discard === 'saving' ? 'Discarding…' : 'Discard round'}
            secondary
            onPress={async () => {
              setDiscard('saving');
              if (await commit((current) => discardRound(current, round.id))) exit();
              else setDiscard('failed');
            }}
          />
        </Sheet>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  gps: {
    position: 'absolute',
    right: 14,
    backgroundColor: c.overlay,
    borderWidth: 1,
    borderColor: '#FFFFFF55',
    borderRadius: 22,
    gap: 5,
    paddingHorizontal: 11,
  },
  header: { position: 'absolute', left: 2, right: 8 },
  shortcuts: { position: 'absolute', left: 12, right: 14, gap: 6 },
  about: {
    justifyContent: 'center',
    backgroundColor: c.overlay,
    paddingHorizontal: 8,
    borderRadius: 22,
  },
  back: { alignItems: 'center', justifyContent: 'center', marginRight: -6 },
  divider: { height: 20, width: 1, backgroundColor: '#FFFFFF65', marginHorizontal: 3 },
});

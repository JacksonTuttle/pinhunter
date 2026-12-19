import { GreenView, GreenInfo } from './GreenView';
import { recommendClub } from './bag';
import { mapHoles } from '@/features/terrain/land';
import { Explorer } from '@/features/terrain/Explorer';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Button, Demo, Screen, Tap, Txt, styles } from '@/ui/components';
import { ChevronLeft, Check, ChevronDown, LocateFixed, Info } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c } from '@/ui/theme';
import { CourseView } from './CourseView';
import { RoundPanel } from './RoundPanel';
import { ScoreEntry, Correction } from './ScoreEntry';
import { Scorecard } from './Scorecard';
import {
  canChooseEleven,
  chooseEleven,
  editHole,
  finish,
  correctScore,
  relativeLabel,
  type InProgress,
  type DemoShot,
} from './golf';
import { cardSummary, resultName } from './scoring';
import { Caddie } from './Caddie';
import { forecast } from './forecast';
import type { Target } from './accuracy';
import { missColor } from './Tracer';
import { CaddieBag } from '@/ui/Brand';
import { holesFor, teeLabel } from './yardages';
import { YardageGuide } from './YardageGuide';
import { clubTarget, distance, tee } from './geometry';

type Menu =
  | 'gps'
  | 'clubs'
  | 'score'
  | 'review'
  | 'card'
  | 'discard'
  | 'tracking'
  | 'info'
  | 'yards'
  | 'caddie'
  | null;
function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
export default function ActiveRound() {
  const { data } = useGame();
  const [explore, setExplore] = useState(false);
  const { entry } = useLocalSearchParams<{ entry?: string }>();
  const [menu, setMenu] = useState<Menu>(entry === 'scores' ? 'score' : null);
  if (!data.active)
    return (
      <Screen title="Play">
        <Button label="Round setup" onPress={() => router.replace('/play')} />
      </Screen>
    );
  const r = data.active;
  return (
    <HoleView
      key={r.id}
      startInScoring={entry === 'scores'}
      explore={explore}
      setExplore={setExplore}
      round={r}
      menu={menu}
      setMenu={setMenu}
    />
  );
}

function HoleView({
  round,
  startInScoring,
  explore,
  setExplore,
  menu,
  setMenu,
}: {
  round: InProgress;
  startInScoring: boolean;
  explore: boolean;
  setExplore: (value: boolean) => void;
  menu: Menu;
  setMenu: (m: Menu) => void;
}) {
  const { update, data } = useGame();
  const { width, fontScale } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const compact = width < 360 || fontScale > 1.18;
  const { index, scores } = round;
  const holes = holesFor(round.card);
  const { yards, par } = holes[index]!;
  const shots = scores[index]!.shots ?? [];
  const ball = shots.at(-1)?.landing ?? tee;
  const pin = { x: 0, y: yards };
  const remaining = distance(ball, pin);
  const hole = mapHoles(round.card)[index]!;
  const [gps, setGps] = useState(false);
  const [continuous, setContinuous] = useState(startInScoring);
  const [showStats, setShowStats] = useState(true);
  const [editing, setEditing] = useState<number | null>(null);
  const bag = data.bag ?? golfer.clubs;
  const suggested = recommendClub(bag, remaining);
  const [club, setClub] = useState(suggested);
  const [target, setTarget] = useState(() => clubTarget(ball, pin, club.yards));
  const cursor = index + '-' + shots.length + '-' + yards;
  const [showTraces, toggleTraces] = useState(true);
  const [focus, setFocus] = useState<Target | null>(null);
  const kind = focus ?? (par === 3 || shots.length ? 'gir' : 'fairway');
  const model = useMemo(() => forecast(data.rounds, round, kind), [data.rounds, round, kind]);
  const traces = { enabled: showTraces && !!round.card, miss: model.miss?.direction };
  const [lastCursor, setLastCursor] = useState(cursor);
  const [lastBag, setLastBag] = useState(bag);
  if (lastCursor !== cursor || bag !== lastBag) {
    setLastBag(bag);
    setLastCursor(cursor);
    setFocus(null);
    setClub(suggested);
    setTarget(clubTarget(ball, pin, suggested.yards));
  }
  const tally = cardSummary(round, true);
  const previous = scores[index - 1];
  const shot = Math.round(distance(ball, target));
  const close = () => setMenu(null);
  function saveShots(next: DemoShot[]) {
    update((d) =>
      d.active?.id === round.id ? { ...d, active: editHole(d.active, { shots: next }) } : d,
    );
    close();
  }
  return (
    <View style={styles.screen}>
      {gps ? (
        <GreenView
          key={hole.way}
          hole={hole}
          paused={menu !== null || editing !== null}
          stop={() => setGps(false)}
          score={() => setMenu('score')}
        />
      ) : explore ? (
        <Explorer
          hole={hole}
          index={index}
          top={top}
          exit={() => setExplore(false)}
          play={{ traces, ball, target, yards, aim: setTarget }}
        />
      ) : (
        <CourseView
          traces={traces}
          onExplore={() => setExplore(true)}
          top={top}
          ball={ball}
          pin={pin}
          yards={yards}
          target={target}
          onTarget={setTarget}
          carry={club.yards}
          hole={hole}
          onReset={() => setTarget(clubTarget(ball, pin, club.yards))}
        />
      )}
      <View style={[styles.row, s.header, { top: Math.max(10, top), gap: compact ? 4 : 9 }]}>
        <Tap accessibilityLabel="Leave and save progress" onPress={leave} style={s.back}>
          <ChevronLeft color={c.pearl} size={26} />
        </Tap>
        <Tap
          style={[styles.row, { gap: 2 }]}
          accessibilityLabel="Open scorecard"
          accessibilityValue={{ text: 'Hole ' + (index + 1) }}
          onPress={() => setMenu('card')}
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
            adjustsFontSizeToFit
            numberOfLines={1}
            style={{ fontSize: compact ? 13 : 15 }}
          >
            Par {par}
            {round.card ? ' · ' + yards + ' yd' : ''}
          </Txt>
          <Txt
            variant="caption"
            color={c.lightGold}
            maxFontSizeMultiplier={1.12}
            style={{ fontSize: compact ? 11 : 12 }}
          >
            {round.card && index !== 10 ? round.card.tee + ' tees' : teeLabel(round.card)}
          </Txt>
        </Tap>
        {gps ? (
          <Tap
            accessibilityLabel="About GPS distances"
            style={[styles.row, { justifyContent: 'center' }]}
            onPress={() => setMenu('gps')}
          >
            <Info size={21} color={c.lightGold} />
          </Tap>
        ) : (
          <Tap
            accessibilityLabel="About demo mode"
            onPress={() => setMenu('info')}
            style={{ justifyContent: 'center' }}
          >
            <Demo compact />
          </Tap>
        )}
      </View>
      {!gps && round.card && (
        <Tap
          accessibilityLabel="GPS distances"
          style={[styles.row, s.gps, { top: Math.max(10, top) + 46 }]}
          onPress={() => setMenu('gps')}
        >
          <LocateFixed size={17} color={c.lightGold} />
          <Txt variant="caption" color={c.pearl}>
            GPS
          </Txt>
        </Tap>
      )}
      {menu === 'gps' && (
        <GreenInfo
          active={gps}
          close={close}
          start={() => {
            close();
            setGps(true);
          }}
        />
      )}
      {!gps && round.card && (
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
            left: 12,
            paddingHorizontal: 10,
            backgroundColor: c.overlay,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: '#FFFFFF55',
            justifyContent: 'center',
            alignItems: 'center',
            maxWidth: width * 0.38,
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
      {menu === 'caddie' && (
        <Caddie
          model={model}
          par={par}
          index={index}
          close={close}
          select={setFocus}
          enabled={showTraces}
          toggle={() => toggleTraces((v) => !v)}
        />
      )}
      {!gps && (
        <RoundPanel
          recap={
            previous && tally.count === index
              ? {
                  last: `Hole ${index} · ${resultName(previous.strokes, holes[index - 1]!.par, true)}`,
                  total: `${relativeLabel(tally.relative)} thru ${tally.count}`,
                  edit: () => setEditing(index - 1),
                  card: () => setMenu('card'),
                }
              : undefined
          }
          club={club.name}
          shot={shot}
          select={() => setMenu('clubs')}
          score={() => setMenu('score')}
          track={() => setMenu('tracking')}
          card={round.card}
          index={index}
        />
      )}
      {menu === 'clubs' && (
        <Sheet title="Select club" close={close}>
          <View style={styles.between}>
            <Txt variant="caption" color={c.secondary}>
              {data.bag ? 'My carry' : 'Demo carry'} · yd
            </Txt>
            <Tap
              style={{ justifyContent: 'center' }}
              onPress={() => {
                close();
                router.push('/bag');
              }}
            >
              <Txt variant="strong" color={c.lightGold}>
                Edit bag
              </Txt>
            </Tap>
          </View>
          {bag.map((item) => (
            <Tap
              key={item.name}
              style={styles.between}
              accessibilityState={{ selected: item.name === club.name }}
              onPress={() => {
                setClub(item);
                setTarget(clubTarget(ball, pin, item.yards));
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
              <Txt variant="strong">{item.yards} yd</Txt>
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
          <YardageGuide
            card={round.card}
            count={round.length}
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
        <Sheet title="Demo mode" close={close}>
          <Txt>
            Tap to aim or drag the white ring. Open 3D to explore this hole. Tap the hole number to
            review scores or discard a round.{' '}
            {round.card
              ? 'Tap the shot distance to see tee yardages.'
              : 'Open Yardages in Play to see the published tees.'}
          </Txt>
          <Txt color={c.secondary}>
            Aerial photos show the actual hole. The route and green center are approximate.{' '}
            {round.card
              ? 'The header shows the published length for your tee.'
              : 'This older round keeps the original practice layout.'}{' '}
            The golfer, target, remaining yards and shots are simulated. Check daily markers and pin
            positions on site. {round.card ? 'Tap GPS for green estimates.' : ''}
          </Txt>
          <Button label="Back to the hole" onPress={close} />
        </Sheet>
      )}
      {menu === 'tracking' && (
        <Sheet title="Track a demo shot" close={close}>
          <Txt variant="heading">
            {club.name} · {shot} yd
          </Txt>
          <Txt>Move the demo ball to your target. Keep your score separately.</Txt>
          {shots.map((item, i) => (
            <View style={styles.between} key={i}>
              <Txt variant="caption">
                {i + 1}. {item.club}
              </Txt>
              <Txt variant="caption">
                {Math.round(distance(shots[i - 1]?.landing ?? tee, item.landing))} yd
              </Txt>
            </View>
          ))}
          <Button
            label="Save demo shot"
            disabled={!shot}
            onPress={() => saveShots([...shots, { club: club.name, landing: target }])}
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
          round={round}
          close={close}
          review={() => setMenu('review')}
          card={() => setMenu('card')}
          continuous={continuous}
          toggleContinuous={() => setContinuous((v) => !v)}
          showStats={showStats}
          toggleStats={() => setShowStats((v) => !v)}
        />
      )}
      {editing !== null ? (
        <Correction
          selected={round.card}
          index={editing}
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
            close={close}
            footer={
              menu === 'review' ? (
                <Button
                  label="Finish & save"
                  onPress={() => {
                    const completed = finish(round);
                    update((d) =>
                      d.active?.id === round.id
                        ? { ...d, active: null, rounds: [completed, ...d.rounds] }
                        : d,
                    );
                    router.replace({ pathname: '/scorecard', params: { id: round.id } });
                  }}
                />
              ) : (
                <Button label={'Score hole ' + (index + 1)} onPress={() => setMenu('score')} />
              )
            }
          >
            <Scorecard round={round} onEdit={setEditing} inProgress={menu === 'card'} />
            {menu === 'review' ? (
              <Button label="Edit scores" secondary onPress={() => setMenu('score')} />
            ) : (
              <Tap
                style={{ alignItems: 'center', justifyContent: 'center' }}
                onPress={() => setMenu('discard')}
              >
                <Txt variant="caption" color={c.danger}>
                  Discard round
                </Txt>
              </Tap>
            )}
          </Sheet>
        )
      )}
      {menu === 'discard' && (
        <Sheet title="Discard round?" close={close}>
          <Txt>
            This will remove the current round and its shots. Your finished rounds will stay in
            history.
          </Txt>
          <Button label="Keep playing" onPress={close} />
          <Button
            label="Discard round"
            secondary
            onPress={() => {
              update((d) => ({ ...d, active: null }));
              leave();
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
  header: { position: 'absolute', left: 2, right: 15 },
  back: { alignItems: 'center', justifyContent: 'center', marginRight: -6 },
  divider: { height: 20, width: 1, backgroundColor: '#FFFFFF65', marginHorizontal: 3 },
});

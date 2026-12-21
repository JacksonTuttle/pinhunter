import { ClubInsight } from './ClubInsight';
import { useState } from 'react';
import { View } from 'react-native';
import { ChevronDown, Minus, Plus } from '@/ui/icons';
import { Button, Tap, Txt, styles, Options, Screen, feedback } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { colors as c, space } from '@/ui/theme';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { mapHoles, toGround, type MappedHole } from '../terrain/land';
import { freshMark, measureShot, nextGpsStroke, type GpsShot, type ShotMark } from './gpsShots';
import { ShotReadings } from './ShotReadings';
import { defaultCard, holesFor, type Card } from './yardages';
import { courseIndex, editHole, maxStrokes, type InProgress } from './golf';

type Props = {
  card: Card;
  index: number;
  hole: MappedHole;
  mark: ShotMark | null;
  shots: GpsShot[];
  save: (next: GpsShot[]) => void;
  suggested?: string;
  approach?: string;
  resetTarget?: () => void;
  rehearsal?: boolean;
  onTracking?: (active: boolean) => void;
};

function Tracker({
  card,
  index,
  hole,
  mark,
  shots,
  save,
  rehearsal,
  onTracking,
  suggested,
  approach,
  resetTarget,
}: Props) {
  const { data } = useGame();
  const bag = data.bag ?? golfer.clubs;
  const [open, show] = useState(false);
  const [selection, select] = useState<string>();
  const club = selection ?? suggested ?? bag[0]!.name;
  const [start, setStart] = useState<ShotMark | null>(null);
  const [error, setError] = useState('');
  const next = nextGpsStroke(shots);
  const [skipped, skip] = useState(0);
  const stroke = next + skipped;
  const [changingClub, changeClub] = useState(false);
  const distance = start && mark ? measureShot(hole, club, start, mark, mark.timestamp) : null;
  const result = distance ? { ...distance, stroke } : null;
  function begin(name: string) {
    if (start || !mark || !freshMark(mark, rehearsal ? mark.timestamp : Date.now())) {
      setError('Wait for a fresh position.');
      show(true);
      return;
    }
    select(name);
    onTracking?.(true);
    setStart({ position: mark.position, accuracy: mark.accuracy, timestamp: mark.timestamp });
    feedback();
    show(false);
  }
  function act(chain = false) {
    if (stroke > maxStrokes || !open) return;
    if (!mark || !freshMark(mark, rehearsal ? mark.timestamp : Date.now()))
      return setError('Wait for a fresh position.');
    if (!start) {
      return begin(club);
    } else {
      const end = measureShot(hole, club, start, mark, rehearsal ? mark.timestamp : Date.now());
      if (!end) return setError('Move to your ball and wait for a clearer reading.');
      save([...shots, { ...end, stroke }]);
      resetTarget?.();
      skip(0);
      if (chain) {
        select(approach ?? club);
        setStart({ position: mark.position, accuracy: mark.accuracy, timestamp: mark.timestamp });
      } else {
        onTracking?.(false);
        setStart(null);
      }
    }
    show(false);
  }
  return (
    <>
      <View
        style={[
          styles.row,
          { gap: space.sm, borderTopWidth: 1, borderTopColor: c.stroke, marginBottom: space.xs },
        ]}
      >
        <Tap
          style={[styles.row, { flex: 1, flexWrap: 'wrap', alignContent: 'center', rowGap: 0 }]}
          onPress={() => {
            setError('');
            changeClub(false);
            if (!start) {
              skip(0);
              select(undefined);
            }
            show(true);
          }}
        >
          <Txt variant="strong" color={c.lightGold}>
            {start ? 'Finish shot' : rehearsal ? 'Try a shot' : 'Track GPS shot'}
          </Txt>
          {!rehearsal && !start && <ChevronDown color={c.lightGold} size={15} />}
          <Txt variant="caption" color={c.secondary} style={{ flexShrink: 1 }}>
            {start
              ? club + (result ? ' · ≈' + result.yards + ' yd' : ' · At ball?')
              : !rehearsal && suggested && mark
                ? (data.bag ? '' : 'Demo · ') + suggested
                : shots.length
                  ? 'Last · ' + shots.at(-1)!.club + ' · ≈' + shots.at(-1)!.yards + ' yd'
                  : suggested
                    ? (data.bag ? '' : 'Demo · ') + suggested
                    : 'Mark your start'}
          </Txt>
        </Tap>
        {!rehearsal && !start && suggested && mark && next <= maxStrokes && (
          <Tap
            accessibilityLabel={'Mark start with ' + suggested}
            style={{
              justifyContent: 'center',
              paddingHorizontal: space.sm,
              borderLeftWidth: 1,
              borderLeftColor: c.stroke,
            }}
            onPress={() => {
              skip(0);
              setError('');
              changeClub(false);
              begin(suggested);
            }}
          >
            <Txt variant="strong" color={c.lightGold}>
              Mark start
            </Txt>
          </Tap>
        )}
      </View>
      {open && (
        <Sheet
          title={rehearsal ? 'Practice · Sample positions' : 'GPS shot'}
          close={() => show(false)}
          footer={
            <View style={styles.group}>
              <Button
                disabled={!mark || (!!start && !result) || stroke > maxStrokes}
                label={start ? (rehearsal ? 'Keep practice shot' : 'Save GPS shot') : 'Mark start'}
                onPress={() => act()}
              />
              {start && !rehearsal && result && stroke < maxStrokes && (
                <Button secondary label="Save & start next" onPress={() => act(true)} />
              )}
            </View>
          }
        >
          {!rehearsal && !start && !!shots.length && (
            <Txt color={c.secondary}>
              Last shot · {shots.at(-1)!.club} · ≈{shots.at(-1)!.yards} yd
            </Txt>
          )}
          {!rehearsal && next <= maxStrokes && (
            <>
              <View style={styles.between}>
                <Txt variant="heading" accessibilityLiveRegion="polite">
                  Stroke {stroke}
                </Txt>
                <View style={styles.row}>
                  <Tap
                    accessibilityLabel="Previous stroke number"
                    disabled={!skipped}
                    haptic
                    style={{ alignItems: 'center', justifyContent: 'center' }}
                    onPress={() => skip((n) => Math.max(0, n - 1))}
                  >
                    <Minus color={c.lightGold} size={20} />
                  </Tap>
                  <Tap
                    accessibilityLabel="Next stroke number"
                    disabled={stroke >= maxStrokes}
                    haptic
                    style={{ alignItems: 'center', justifyContent: 'center' }}
                    onPress={() => skip((n) => Math.min(maxStrokes - next, n + 1))}
                  >
                    <Plus color={c.lightGold} size={20} />
                  </Tap>
                </View>
              </View>
              <Txt variant="caption" color={c.secondary}>
                {skipped
                  ? 'Skipped strokes stay unmeasured. Include them in Score.'
                  : 'Missed a shot? Adjust the stroke number. Enter your total in Score.'}
              </Txt>
            </>
          )}
          {start ? (
            <View style={styles.group}>
              <Tap style={styles.between} onPress={() => changeClub(!changingClub)}>
                <Txt variant="strong" style={{ flex: 1 }}>
                  {club}
                </Txt>
                <Txt color={c.lightGold}>{changingClub ? 'Done' : 'Change club'}</Txt>
              </Tap>
              {result ? (
                <>
                  <Txt variant="number">{result.yards} yd</Txt>
                  <Txt color={c.secondary}>
                    Total distance · Estimated uncertainty ±{result.errorYards} yd
                  </Txt>
                  {!rehearsal && (
                    <>
                      <ShotReadings card={card} index={index} measured={[...shots, result]} />
                      {stroke < maxStrokes && (
                        <Txt variant="caption" color={c.secondary}>
                          Save & start next marks this spot for your next shot with{' '}
                          {approach ?? club}
                          {!data.bag && ' (demo bag)'}. You can change clubs before saving.
                        </Txt>
                      )}
                    </>
                  )}
                </>
              ) : (
                <Txt>
                  {rehearsal
                    ? 'Close and choose another sample position.'
                    : 'Stand beside your ball. Wait for a new position farther than the reported GPS error.'}
                </Txt>
              )}
              <Button
                secondary
                label="Cancel tracking"
                onPress={() => {
                  onTracking?.(false);
                  setStart(null);
                  show(false);
                }}
              />
            </View>
          ) : (
            <>
              <Txt>
                {rehearsal
                  ? 'Choose a club and mark the simulated starting point.'
                  : 'Stand at your ball and mark the start before swinging. At the next lie, tap Finish shot.'}
              </Txt>
              <Txt color={c.secondary} variant="caption">
                {rehearsal
                  ? 'These shots disappear when you leave.'
                  : 'Only the stroke number, club, total distance, uncertainty and estimated result are saved. Finish before leaving this hole.'}
              </Txt>
              {shots.length > 0 && (
                <Button
                  secondary
                  label="Undo last shot"
                  onPress={() => {
                    save(shots.slice(0, -1));
                    show(false);
                  }}
                />
              )}
            </>
          )}
          {(!start || changingClub) && (
            <>
              <Txt variant="strong">
                {data.bag ? 'My bag' : 'Demo bag'} · {club}
              </Txt>
              <View style={[styles.row, { flexWrap: 'wrap', gap: space.sm }]}>
                {bag.map(({ name }) => (
                  <Tap
                    key={name}
                    haptic={name !== club}
                    onPress={() => {
                      select(name);
                      changeClub(false);
                    }}
                    accessibilityState={{ selected: name === club }}
                    style={{
                      paddingHorizontal: space.sm,
                      justifyContent: 'center',
                      borderBottomWidth: 2,
                      borderColor: name === club ? c.gold : 'transparent',
                    }}
                  >
                    <Txt variant="caption" color={name === club ? c.lightGold : c.secondary}>
                      {name}
                    </Txt>
                  </Tap>
                ))}
              </View>
            </>
          )}
          {!rehearsal && <ClubInsight club={club} />}
          {next > maxStrokes && <Txt>Shot limit reached for this hole.</Txt>}
          {!mark && (
            <Txt accessibilityRole="alert">Waiting for an accurate position on this hole.</Txt>
          )}
          {!!error && (
            <Txt accessibilityRole="alert" color={c.danger}>
              {error}
            </Txt>
          )}
        </Sheet>
      )}
    </>
  );
}

export function GpsTracker({
  round,
  hole,
  mark,
  onTracking,
  suggested,
  approach,
  resetTarget,
}: {
  suggested?: string;
  approach?: string;
  resetTarget: () => void;
  onTracking: (active: boolean) => void;
  round: InProgress;
  hole: MappedHole;
  mark: ShotMark | null;
}) {
  const { update } = useGame();
  if (!round.card) return null;
  const shots = round.scores[round.index]!.gpsShots ?? [];
  return (
    <Tracker
      card={round.card}
      onTracking={onTracking}
      suggested={suggested}
      approach={approach}
      resetTarget={resetTarget}
      index={courseIndex(round, round.index)}
      hole={hole}
      mark={mark}
      shots={shots}
      save={(next) =>
        update((d) =>
          d.active?.id === round.id &&
          d.active.index === round.index &&
          (d.active.scores[round.index]!.gpsShots?.length ?? 0) === shots.length
            ? { ...d, active: editHole(d.active, { gpsShots: next }) }
            : d,
        )
      }
    />
  );
}

const locations = ['Tee', 'Left rough', 'Green'] as const;
export function ShotPractice() {
  const [location, move] = useState<(typeof locations)[number]>('Tee');
  const [shots, save] = useState<GpsShot[]>([]);
  const [tick, advance] = useState(1);
  const hole = mapHoles(defaultCard)[0]!;
  const position =
    location === 'Tee'
      ? hole.tee
      : location === 'Green'
        ? hole.pin
        : toGround(hole, { x: -35, y: 260 }, holesFor(defaultCard)[0]!.yards);
  return (
    <Screen title="Shot practice" demo back>
      <Txt variant="heading">Eagle Hills · Hole 1</Txt>
      <Txt>
        Mark a start at the tee. Choose a new position below to simulate walking to the ball, then
        finish your shot.
      </Txt>
      <Txt color={c.secondary}>
        Sample positions only. GPS is off. Nothing here enters your rounds or stats.
      </Txt>
      <Options
        options={locations}
        selected={location}
        onSelect={(place) => {
          move(place);
          advance((t) => t + 1);
        }}
      />
      <Tracker
        rehearsal
        card={defaultCard}
        index={0}
        hole={hole}
        mark={{ position, accuracy: 2, timestamp: tick }}
        shots={shots}
        save={save}
      />
      {shots.map((s, i) => (
        <Txt key={i}>
          Shot {i + 1} · {s.club} · {s.yards} yd
        </Txt>
      ))}
      <ShotReadings card={defaultCard} index={0} measured={shots} rehearsal />
    </Screen>
  );
}

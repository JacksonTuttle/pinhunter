import { useState } from 'react';
import { View } from 'react-native';
import { Button, Tap, Txt, styles, Options, Screen } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { colors as c, space } from '@/ui/theme';
import { golfer } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { mapHoles, toGround, type MappedHole } from '../terrain/land';
import { freshMark, measureShot, type GpsShot, type ShotMark } from './gpsShots';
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
  rehearsal?: boolean;
  onTracking?: (active: boolean) => void;
};

function Tracker({ card, index, hole, mark, shots, save, rehearsal, onTracking }: Props) {
  const { data } = useGame();
  const bag = data.bag ?? golfer.clubs;
  const [open, show] = useState(false);
  const [club, select] = useState(bag[0]!.name);
  const [start, setStart] = useState<ShotMark | null>(null);
  const [error, setError] = useState('');
  const result = start && mark ? measureShot(hole, club, start, mark, mark.timestamp) : null;
  function act() {
    if (!mark || !freshMark(mark, rehearsal ? mark.timestamp : Date.now()))
      return setError('Wait for a fresh position.');
    if (!start) {
      onTracking?.(true);
      setStart({ position: mark.position, accuracy: mark.accuracy, timestamp: mark.timestamp });
    } else {
      const end = measureShot(hole, club, start, mark, rehearsal ? mark.timestamp : Date.now());
      if (!end) return setError('Move to your ball and wait for a clearer reading.');
      save([...shots, end]);
      onTracking?.(false);
      setStart(null);
    }
    show(false);
  }
  return (
    <>
      <Tap
        style={[styles.between, { flexWrap: 'wrap' }]}
        onPress={() => {
          setError('');
          show(true);
        }}
      >
        <Txt variant="strong" color={c.lightGold}>
          {start ? 'Finish shot' : rehearsal ? 'Try a shot' : 'Track GPS shot'}
        </Txt>
        <Txt
          variant="caption"
          color={c.secondary}
          style={{ flexShrink: 1 }}
          accessibilityLiveRegion="polite"
        >
          {start
            ? club + (result ? ' · ≈' + result.yards + ' yd' : ' · At ball?')
            : shots.length
              ? 'Last · ' + shots.at(-1)!.club + ' · ≈' + shots.at(-1)!.yards + ' yd'
              : 'Mark your start'}
        </Txt>
      </Tap>
      {open && (
        <Sheet
          title={rehearsal ? 'Practice · Sample positions' : 'GPS shot'}
          close={() => show(false)}
          footer={
            <Button
              disabled={!mark || (!!start && !result) || shots.length >= maxStrokes}
              label={start ? (rehearsal ? 'Keep practice shot' : 'Save GPS shot') : 'Mark start'}
              onPress={act}
            />
          }
        >
          {start ? (
            <View style={styles.group}>
              <Txt variant="heading">{club}</Txt>
              {result ? (
                <>
                  <Txt variant="number">{result.yards} yd</Txt>
                  <Txt color={c.secondary}>
                    Total distance · Estimated uncertainty ±{result.errorYards} yd
                  </Txt>
                  {!rehearsal && (
                    <ShotReadings card={card} index={index} measured={[...shots, result]} />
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
                  : 'Saves the club, total distance, uncertainty and estimated result on this device. Both positions are discarded. Finish before leaving this hole.'}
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
              <Txt variant="strong">
                {data.bag ? 'My bag' : 'Demo bag'} · {club}
              </Txt>
              <View style={[styles.row, { flexWrap: 'wrap', gap: space.sm }]}>
                {bag.map(({ name }) => (
                  <Tap
                    key={name}
                    haptic={name !== club}
                    onPress={() => select(name)}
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
          {shots.length >= maxStrokes && <Txt>Shot limit reached for this hole.</Txt>}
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
}: {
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

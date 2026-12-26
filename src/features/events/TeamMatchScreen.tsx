import { useState } from 'react';
import { View } from 'react-native';
import { useLocalRecords } from '@/services/useLocalRecords';
import { EntryField } from '@/ui/EntryField';
import { Button, Options, Screen, Section, Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { Sheet } from '@/ui/Sheet';
import { dateLabel, courseFor, relativeLabel } from '../play/golf';
import { defaultCard, cards, holesFor, runCard, teeLabel } from '../play/yardages';
import { gpsTestEnabled } from '../profile/gpsTestEnabled';
import {
  formats,
  teams,
  matches,
  saveHole,
  scoreCount,
  standings,
  rules,
  sampleHole,
  validMatch,
  type Format,
  type Match,
  type TeamHole,
} from './teamMatch';

const palette = [c.gold, c.mint, c.blue, '#F0B6BF'];
function Pair({ players, index }: { players: string[]; index: number }) {
  const color = palette[index]!;
  const pair = players.slice(2 * index, 2 * index + 2);
  return (
    <View style={[styles.row, { flex: 1 }]}>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color,
        }}
      >
        <Txt variant="strong" color={c.navy}>
          {pair
            .map((p) => Array.from(p)[0])
            .join('')
            .toUpperCase()}
        </Txt>
      </View>
      <View style={{ flexShrink: 1 }}>
        <Txt color={color} variant="strong">
          {teams[index]}
        </Txt>
        <Txt variant="caption">{pair.join(' & ')}</Txt>
      </View>
    </View>
  );
}
function Board({ match }: { match: Match }) {
  const { rows, carry, cup } = standings(match);
  const finished = match.length === match.holes.length;
  const isCup = match.format === 'Cup';
  const winners = rows.filter((r) => r.strokes === rows[0]!.strokes).map((r) => r.team);
  return (
    <>
      <Txt color={c.secondary}>
        {courseFor(match.card).name} · {match.format} · {match.holes.length}/{match.length}
      </Txt>
      {match.sample && <Txt color={c.gold}>Simulation · Sample scores</Txt>}
      {isCup ? (
        <Txt variant="subheading" color={c.gold}>
          Gold + Sky {cup[0]} · Pine + Rose {cup[1]}
        </Txt>
      ) : (
        finished && (
          <Txt variant="subheading" color={c.gold}>
            {winners.length === 1 ? 'Winner' : 'Tied'} · {winners.join(' & ')}
          </Txt>
        )
      )}
      {rows.map((row) => (
        <View key={row.team} style={styles.between}>
          <Pair index={row.index} players={match.players} />
          <View style={{ alignItems: 'flex-end' }}>
            <Txt variant="strong">
              {isCup ? row.points + ' pts' : row.strokes + '  ·  ' + relativeLabel(row.relative)}
            </Txt>
            <Txt variant="caption" color={c.secondary}>
              {row.skins} skins · {row.bonus} flags
            </Txt>
          </View>
        </View>
      ))}
      <Txt variant="caption" color={c.secondary}>
        Tied skins carry forward.{' '}
        {carry > 0 ? carry + (finished ? ' unclaimed.' : ' carried.') : ''} Flags count side
        contests separately.
      </Txt>
    </>
  );
}

export default function TeamMatchScreen() {
  const { data, busy, error, save } = useLocalRecords(matches);
  const [panel, show] = useState<'new' | 'hole' | 'history' | 'remove'>();
  const [card, course] = useState(defaultCard);
  const [length, size] = useState<9 | 18>(18);
  const [format, choose] = useState<Format>('Scramble');
  const [name, rename] = useState('Eagle Hills 2v2v2v2');
  const [players, setPlayers] = useState(Array.from({ length: 8 }, (_, i) => 'Player ' + (i + 1)));
  const [index, go] = useState(0);
  const [hole, setHole] = useState<TeamHole>({ scores: [] });
  const [previous, select] = useState<Match>();
  const close = () => {
    if (!busy) show(undefined);
  };
  if (!data)
    return (
      <Screen title="Team match" back demo={false}>
        <Txt>{error || 'Opening scorebook…'}</Txt>
      </Screen>
    );
  const active = data.games.find((m) => m.holes.length < m.length);
  const draft: Match = {
    name,
    format,
    card,
    date: new Date().toISOString(),
    length,
    players,
    holes: [],
    sample: false,
  };
  const warning = error ? (
    <Txt color={c.danger} accessibilityRole="alert">
      {error}
    </Txt>
  ) : null;
  async function start(sample: boolean) {
    if (data && !active && (await save({ games: [{ ...draft, sample }, ...data.games] }))) close();
  }
  function edit(match: Match, i: number) {
    go(i);
    setHole(
      match.holes[i] ??
        (match.sample
          ? sampleHole(match, i)
          : { scores: Array(scoreCount(match.format)).fill(holesFor(match.card)[i]!.par) }),
    );
    show('hole');
  }
  const removing = previous ?? active;
  return (
    <Screen title="Team match" back demo={false}>
      <Txt color={c.secondary}>Four pairs · One scorekeeper · Saved on this device</Txt>
      {warning}
      {active ? (
        <>
          <Section title={active.name} />
          <Button
            label={'Score hole ' + (active.holes.length + 1)}
            onPress={() => edit(active, active.holes.length)}
          />
          <Board match={active} />
          {!!active.holes.length && <Section title="Correct a hole" />}
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {active.holes.map((h, i) => (
              <Tap
                key={i}
                style={{
                  backgroundColor: c.elevated,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 12,
                }}
                onPress={() => edit(active, i)}
                accessibilityLabel={'Edit hole ' + (i + 1)}
              >
                <Txt>{i + 1}</Txt>
              </Tap>
            ))}
          </View>
          <Button
            label="Discard match"
            secondary
            onPress={() => {
              select(undefined);
              show('remove');
            }}
          />
        </>
      ) : (
        <Button label="New team match" onPress={() => show('new')} />
      )}
      {data.games.some((m) => m !== active) && <Section title="Results" />}
      {data.games
        .filter((m) => m !== active)
        .map((m) => (
          <Tap
            key={m.date}
            style={{ justifyContent: 'center' }}
            onPress={() => {
              select(m);
              show('history');
            }}
          >
            <Txt variant="strong">{m.name}</Txt>
            <Txt color={c.secondary} variant="caption">
              {m.sample ? 'Demo · ' : ''}
              {dateLabel(m.date)} · {m.format} · {m.length} holes
            </Txt>
          </Tap>
        ))}
      {panel === 'new' && (
        <Sheet title="New team match" close={close} busy={busy}>
          <EntryField label="Match name" value={name} maxLength={50} onChangeText={rename} />
          <Txt variant="strong">Course · {teeLabel(card)}</Txt>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {cards.map((item) => (
              <Tap
                key={item.version}
                accessibilityState={{ selected: item === card }}
                style={{
                  justifyContent: 'center',
                  paddingHorizontal: 9,
                  backgroundColor: item === card ? c.gold : c.elevated,
                  borderRadius: 9,
                }}
                onPress={() => {
                  if (name === courseFor(card).name + ' 2v2v2v2' || name === 'Eagle Hills 2v2v2v2')
                    rename(courseFor(item).name + ' 2v2v2v2');
                  course(item);
                  if (item.version === runCard.version) size(9);
                }}
              >
                <Txt variant="caption" color={item === card ? c.navy : c.pearl}>
                  {courseFor(item).name}
                </Txt>
              </Tap>
            ))}
          </View>
          <Options
            options={card.version === runCard.version ? [9] : [9, 18]}
            selected={length}
            onSelect={size}
            label={(n) => n + ' holes'}
          />
          <Options options={formats} selected={format} onSelect={choose} />
          <Txt>{rules[format]}</Txt>
          {teams.map((team, i) => (
            <View style={styles.row} key={team}>
              {[0, 1].map((k) => {
                const n = 2 * i + k;
                return (
                  <View style={{ flex: 1 }} key={n}>
                    <EntryField
                      label={team + ' · Player ' + (k + 1)}
                      value={players[n]}
                      maxLength={22}
                      onChangeText={(v) =>
                        setPlayers((prev) => prev.map((p, j) => (j === n ? v : p)))
                      }
                    />
                  </View>
                );
              })}
            </View>
          ))}
          {warning}
          <Button
            label="Start match"
            disabled={!validMatch(draft) || busy}
            onPress={() => start(false)}
          />
          {gpsTestEnabled && (
            <Button
              label="Simulate eight golfers"
              secondary
              disabled={!validMatch(draft) || busy}
              onPress={() => start(true)}
            />
          )}
        </Sheet>
      )}
      {panel === 'hole' && active && (
        <Sheet
          title={'Hole ' + (index + 1) + ' · Par ' + holesFor(active.card)[index]!.par}
          close={close}
          busy={busy}
        >
          {active.sample && <Txt color={c.gold}>Sample scores · Simulation</Txt>}
          <Txt variant="caption" color={c.secondary}>
            {rules[active.format]}
          </Txt>
          {hole.scores.map((score, i) => {
            const team = active.format === 'Scramble' ? i : Math.floor(i / 2);
            const label = active.format === 'Scramble' ? teams[i]! : active.players[i]!;
            const change = (by: number) =>
              setHole((h) => ({
                ...h,
                scores: h.scores.map((v, j) => (j === i ? Math.max(1, Math.min(25, v + by)) : v)),
              }));
            return (
              <View style={styles.row} key={i}>
                <Txt style={{ flex: 1 }} color={palette[team]}>
                  {label}
                </Txt>
                <Tap
                  style={styles.row}
                  accessibilityLabel={'Subtract stroke for ' + label}
                  disabled={score <= 1}
                  onPress={() => change(-1)}
                >
                  <Txt variant="heading">−</Txt>
                </Tap>
                <Txt variant="number" style={{ minWidth: 33, textAlign: 'center' }}>
                  {score}
                </Txt>
                <Tap
                  style={[styles.row, { justifyContent: 'center' }]}
                  accessibilityLabel={'Add stroke for ' + label}
                  disabled={score >= 25}
                  onPress={() => change(1)}
                >
                  <Txt variant="heading">+</Txt>
                </Tap>
              </View>
            );
          })}
          <Txt variant="strong">
            {holesFor(active.card)[index]!.par === 3 ? 'Closest to pin' : 'Long drive'} · Optional
            flag
          </Txt>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {teams.map((team, i) => (
              <Tap
                style={{
                  paddingHorizontal: 8,
                  justifyContent: 'center',
                  borderRadius: 9,
                  backgroundColor: hole.bonus === i ? palette[i] : c.elevated,
                }}
                key={team}
                accessibilityState={{ selected: hole.bonus === i }}
                onPress={() => setHole((h) => ({ ...h, bonus: h.bonus === i ? undefined : i }))}
              >
                <Txt color={hole.bonus === i ? c.navy : palette[i]}>{team}</Txt>
              </Tap>
            ))}
          </View>
          {warning}
          <Button
            label={index + 1 === active.length ? 'Finish match' : 'Save hole'}
            disabled={busy}
            onPress={async () => {
              const next = saveHole(active, index, hole);
              if (await save({ games: data.games.map((g) => (g === active ? next : g)) })) {
                if (next.holes.length === next.length) {
                  select(next);
                  show('history');
                } else close();
              }
            }}
          />
        </Sheet>
      )}
      {panel === 'history' && previous && (
        <Sheet title={previous.name} close={close}>
          <Board match={previous} />
          {previous.holes.map((h, i) => (
            <View key={i} style={styles.between}>
              <Txt variant="caption">Hole {i + 1}</Txt>
              <Txt variant="caption">{h.scores.join(' · ')}</Txt>
            </View>
          ))}
          <Button label="Remove result" secondary onPress={() => show('remove')} />
        </Sheet>
      )}
      {panel === 'remove' && removing && (
        <Sheet title="Delete this match?" busy={busy} close={close}>
          <Txt>{removing.name} and its scores will be removed permanently.</Txt>
          {warning}
          <Button
            label="Delete match"
            disabled={busy}
            onPress={async () => {
              if (await save({ games: data.games.filter((g) => g !== removing) })) {
                select(undefined);
                close();
              }
            }}
          />
        </Sheet>
      )}
    </Screen>
  );
}

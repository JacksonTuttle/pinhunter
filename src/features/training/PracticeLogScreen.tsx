import { SwingReview } from './SwingReview';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useGame } from '@/services/GameProvider';
import { useLocalRecords } from '@/services/useLocalRecords';
import { Button, Metric, Options, Screen, Section, Tap, Txt, styles } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { EntryField } from '@/ui/EntryField';
import { colors as c } from '@/ui/theme';
import { starterBag } from '../play/bag';
import { dateLabel } from '../play/golf';
import {
  calibrate,
  dispersion,
  journal,
  journalMinutes,
  parseStrikes,
  type Strike,
  type Session,
} from './journal';

function Pattern({ shots }: { shots: Strike[] }) {
  const stats = dispersion(shots);
  if (!stats) return null;
  const extent =
    Math.ceil(
      Math.max(
        10,
        ...shots.map((s) => Math.max(Math.abs(s.offline), Math.abs(s.carry - stats.carry))),
      ) / 5,
    ) * 5;
  const scale = 90 / extent;
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        <Metric value={stats.carry} label="Carry · yd" accent />
        <Metric
          value={stats.offline ? Math.abs(stats.offline) + (stats.offline > 0 ? ' R' : ' L') : '0'}
          label="Offline · yd"
        />
        <Metric value={stats.count} label="Shots" />
      </View>
      <View
        accessible
        accessibilityLabel={
          'Dispersion, median distance from group center ' + stats.radius + ' yards'
        }
        style={{ backgroundColor: c.slate, borderRadius: 14 }}
      >
        <Svg viewBox="0 0 300 200" width="100%" height={190}>
          {[30, 60, 90].map((r) => (
            <Circle key={r} cx={150} cy={100} r={r} fill="none" stroke={c.stroke} />
          ))}
          <Line x1={150} y1={5} x2={150} y2={195} stroke={c.gold} strokeDasharray="4 5" />
          <Line x1={24} y1={100} x2={276} y2={100} stroke={c.stroke} />
          {shots.map((s, i) => (
            <Circle
              key={i}
              cx={150 + s.offline * scale}
              cy={100 + (stats.carry - s.carry) * scale}
              r={4.5}
              fill={c.mint}
              fillOpacity={0.8}
              stroke={c.navy}
            />
          ))}
        </Svg>
      </View>
      <Txt variant="caption" color={c.secondary}>
        Medians in yards · Center line is your aim. Longer carries plot higher. Outer ring {extent}{' '}
        yd.
      </Txt>
    </View>
  );
}
function title(s: Session) {
  return s.kind === 'Putting'
    ? s.makes + ' of ' + s.attempts + ' putts'
    : s.club + ' · ' + s.shots.length + ' shots';
}
export default function PracticeLogScreen() {
  const { data: game, commit } = useGame();
  const bag = game.bag ?? starterBag;
  const { data, busy, error, save } = useLocalRecords(journal);
  const [panel, show] = useState<'goal' | 'new' | 'session' | 'delete' | 'swing'>();
  const [selected, select] = useState(0);
  const [goal, setGoal] = useState('');
  const [kind, choose] = useState<Session['kind']>('Carry');
  const [club, pick] = useState(bag[0]!.name);
  const [minutes, time] = useState('20');
  const [attempts, tries] = useState('10');
  const [makes, made] = useState('');
  const [raw, enter] = useState('');
  const [note, write] = useState('');
  const [notice, tell] = useState('');
  const [applying, apply] = useState(false);
  if (!data)
    return (
      <Screen title="Practice journal" back demo={false}>
        <Txt>{error || 'Opening journal…'}</Txt>
      </Screen>
    );
  const shots = parseStrikes(raw);
  const current = data.sessions[selected];
  const stats = current?.kind === 'Carry' ? dispersion(current.shots) : null;
  const match = current?.kind === 'Carry' ? bag.find((b) => b.name === current.club) : undefined;
  const close = () => {
    if (!busy && !applying) {
      show(undefined);
      tell('');
    }
  };
  const warning = error ? (
    <Txt color={c.danger} accessibilityRole="alert">
      {error}
    </Txt>
  ) : null;
  const draft = {
    date: new Date().toISOString(),
    minutes: Number(minutes),
    note: note.trim(),
    ...(kind === 'Carry'
      ? { kind, shots, club }
      : { kind, attempts: Number(attempts), makes: makes.trim() ? Number(makes) : null }),
  };
  const next = { ...data, sessions: [draft, ...data.sessions] };
  return (
    <Screen title="Practice journal" back demo={false}>
      <Section
        title="This week"
        action="Set goal"
        onPress={() => {
          setGoal(String(data.goal));
          show('goal');
        }}
      />
      <View style={styles.row}>
        <Metric value={journalMinutes(data, new Date())} label="Indoor minutes" accent />
        <Metric value={data.goal} label="Weekly goal" />
      </View>
      <View style={{ backgroundColor: c.stroke, height: 5, borderRadius: 4 }}>
        <View
          style={{
            height: 5,
            borderRadius: 4,
            backgroundColor: c.gold,
            width: `${Math.min(100, (journalMinutes(data, new Date()) / data.goal) * 100)}%`,
          }}
        />
      </View>
      <Button label="Log practice" onPress={() => show('new')} />
      <Button label="Compare swings" secondary onPress={() => show('swing')} />
      {panel === 'swing' && <SwingReview close={close} />}
      <Txt variant="caption" color={c.secondary}>
        Indoor practice stays on this device, separate from rounds and guided drills.
      </Txt>
      {warning}
      {data.sessions.map((s, i) => (
        <Tap
          key={s.date}
          style={styles.between}
          onPress={() => {
            select(i);
            show('session');
          }}
        >
          <View style={{ flex: 1 }}>
            <Txt variant="strong">{title(s)}</Txt>
            <Txt variant="caption" color={c.secondary}>
              {dateLabel(s.date)} · {s.minutes} min
            </Txt>
          </View>
          <Txt color={c.lightGold}>
            {s.kind === 'Carry'
              ? dispersion(s.shots)?.carry + ' yd'
              : Math.round((s.makes / s.attempts) * 100) + '%'}
          </Txt>
        </Tap>
      ))}
      {panel === 'goal' && (
        <Sheet title="Weekly goal" close={close} busy={busy}>
          <EntryField
            label="Indoor minutes"
            keyboardType="number-pad"
            value={goal}
            onChangeText={setGoal}
            maxLength={4}
          />
          {warning}
          <Button
            label="Save goal"
            disabled={busy || !journal.valid({ ...data, goal: Number(goal) })}
            onPress={async () => {
              if (await save({ ...data, goal: Number(goal) })) close();
            }}
          />
        </Sheet>
      )}
      {panel === 'new' && (
        <Sheet title="Log practice" close={close} busy={busy}>
          <Options options={['Carry', 'Putting'] as const} selected={kind} onSelect={choose} />
          <EntryField
            label="Minutes"
            value={minutes}
            onChangeText={time}
            maxLength={3}
            keyboardType="number-pad"
          />
          {kind === 'Carry' ? (
            <>
              <Txt variant="strong">Club</Txt>
              <View style={[styles.row, { flexWrap: 'wrap' }]}>
                {bag.map((b) => (
                  <Tap
                    key={b.name}
                    accessibilityState={{ selected: b.name === club }}
                    onPress={() => pick(b.name)}
                    style={{
                      justifyContent: 'center',
                      backgroundColor: b.name === club ? c.gold : c.elevated,
                      borderRadius: 10,
                      paddingHorizontal: 10,
                    }}
                  >
                    <Txt variant="caption" color={b.name === club ? c.navy : c.pearl}>
                      {b.name}
                    </Txt>
                  </Tap>
                ))}
              </View>
              <Txt variant="caption" color={c.secondary}>
                Paste up to 100 launch monitor rows in yards, one shot per line. Separate carry and
                offline by a comma or tab. Left is negative.
              </Txt>
              <EntryField
                multiline
                label="Carry, offline"
                placeholder={'248,-8\n251,4'}
                value={raw}
                onChangeText={enter}
                autoCapitalize="none"
              />
              {shots ? (
                <Pattern shots={shots} />
              ) : (
                !!raw && (
                  <Txt color={c.danger}>
                    Check all rows. Carry must be 1–500 yd and offline within 200 yd.
                  </Txt>
                )
              )}
            </>
          ) : (
            <View style={styles.row}>
              <EntryField
                label="Made"
                keyboardType="number-pad"
                value={makes}
                onChangeText={made}
                maxLength={3}
              />
              <EntryField
                label="Attempts"
                keyboardType="number-pad"
                value={attempts}
                onChangeText={tries}
                maxLength={3}
              />
            </View>
          )}
          <EntryField
            label="Practice notes"
            value={note}
            onChangeText={write}
            maxLength={500}
            multiline
          />
          {warning}
          <Button
            label="Save session"
            disabled={busy || !journal.valid(next)}
            onPress={async () => {
              if (journal.valid(next) && (await save(next))) {
                enter('');
                write('');
                made('');
                select(0);
                show('session');
              }
            }}
          />
        </Sheet>
      )}
      {panel === 'session' && current && (
        <Sheet title={title(current)} close={close} busy={applying}>
          <Txt color={c.secondary}>
            {dateLabel(current.date)} · {current.minutes} min
          </Txt>
          {current.kind === 'Carry' && <Pattern shots={current.shots} />}
          {!!current.note && <Txt>{current.note}</Txt>}
          {match &&
            stats &&
            current.kind === 'Carry' &&
            (stats.count < 5 ? (
              <Txt color={c.secondary}>Log five shots in one session to update your bag.</Txt>
            ) : (
              match.yards !== stats.carry && (
                <Button
                  label={'Set ' + match.name + ' to ' + stats.carry + ' yd'}
                  disabled={applying}
                  onPress={async () => {
                    apply(true);
                    const ok = await commit((g) => ({
                      ...g,
                      bag: calibrate(g.bag ?? starterBag, current.club, current.shots),
                    }));
                    apply(false);
                    tell(ok ? 'Saved to your bag.' : 'Could not save the carry. Try again.');
                  }}
                />
              )
            ))}
          {!!notice && <Txt accessibilityLiveRegion="polite">{notice}</Txt>}
          <Button
            label="Remove session"
            secondary
            disabled={applying}
            onPress={() => show('delete')}
          />
        </Sheet>
      )}
      {panel === 'delete' && current && (
        <Sheet title="Remove session?" close={close} busy={busy}>
          <Txt>{title(current)} will be removed. Your bag will stay the same.</Txt>
          {warning}
          <Button
            label="Confirm removal"
            disabled={busy}
            onPress={async () => {
              if (await save({ ...data, sessions: data.sessions.filter((s) => s !== current) }))
                close();
            }}
          />
        </Sheet>
      )}
    </Screen>
  );
}

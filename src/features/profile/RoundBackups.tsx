import { useEffect, useRef, useState } from 'react';
import { Platform, Share, TextInput, View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { exportBackup, parseBackup, restoreMissing, type Backup } from '@/services/roundBackup';
import { Button, Screen, Txt, styles, feedback } from '@/ui/components';
import { colors as c, space, radius } from '@/ui/theme';

function summary(copy: Backup) {
  return (
    copy.rounds.length +
    ' saved ' +
    (copy.rounds.length === 1 ? 'round' : 'rounds') +
    (copy.active ? ' · 1 in progress' : '')
  );
}

export default function RoundBackups() {
  const { data, commit, saveError, roundCopies } = useGame();
  const [copy, setCopy] = useState<Awaited<ReturnType<typeof roundCopies.read>>>();
  const [review, setReview] = useState<Backup | null>(null);
  const [mode, change] = useState<'replace' | 'import' | 'export' | null>(null);
  const [input, type] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, say] = useState('');
  const [error, fail] = useState('');
  const [unreadable, setUnreadable] = useState(false);
  useEffect(() => {
    let current = true;
    roundCopies
      .read()
      .then((value) => {
        if (current) setCopy(value);
      })
      .catch(() => {
        if (current) {
          setCopy(null);
          setUnreadable(true);
          fail('The separate backup is unreadable. Your current rounds are still here.');
        }
      });
    return () => {
      current = false;
    };
  }, [roundCopies]);
  function reset() {
    setReview(null);
    type('');
    change(null);
    fail('');
    say('');
  }
  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    fail('');
    say('');
    try {
      await work();
    } catch {
      fail('Couldn’t complete that action. Check free space and try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const save = () =>
    run(async () => {
      const value = await roundCopies.save(data);
      setCopy(value);
      setUnreadable(false);
      reset();
      feedback('success');
      say('Backup saved and verified on this device.');
    });
  const restore = () =>
    run(async () => {
      if (!review || !plan || (!plan.count && !plan.draft)) return;
      if (!(await commit((d) => restoreMissing(d, review).next)))
        return fail('Couldn’t save restored rounds. Check free space, then retry.');
      reset();
      feedback('success');
      say(
        'Restored ' +
          plan.count +
          ' saved rounds' +
          (plan.draft ? ' and an active round' : '') +
          '.',
      );
    });
  const plan = review && restoreMissing(data, review);
  const empty = !data.active && !data.rounds.length;
  return (
    <Screen title="Round backups" back demo={false} subtitle={summary(data)}>
      {!!error && (
        <Txt color={c.danger} accessibilityRole="alert">
          {error}
        </Txt>
      )}
      {!!message && (
        <Txt color={c.mint} accessibilityLiveRegion="polite">
          {message}
        </Txt>
      )}
      {review && plan ? (
        <View style={styles.group}>
          <Txt variant="heading">Review restore</Txt>
          <Txt>
            {plan.count} saved rounds to add{plan.draft ? ' · Resume one active round' : ''}
          </Txt>
          <Txt color={c.secondary}>
            {plan.skipped} skipped. Your current round, existing scorecards and settings stay
            unchanged.
          </Txt>
          <Button
            label={busy ? 'Restoring…' : 'Restore missing rounds'}
            disabled={busy || saveError || (!plan.count && !plan.draft)}
            onPress={restore}
          />
          <Button secondary label="Cancel" disabled={busy} onPress={reset} />
        </View>
      ) : mode === 'replace' ? (
        <View style={styles.group}>
          <Txt variant="heading">Replace this backup?</Txt>
          <Txt>
            {copy
              ? 'The separate copy from ' + new Date(copy.date).toLocaleString()
              : 'The unreadable backup'}{' '}
            will be replaced with {summary(data)}. Your current scorecards stay unchanged.
          </Txt>
          <Button label="Replace backup" disabled={busy} onPress={save} />
          <Button secondary label="Cancel" disabled={busy} onPress={reset} />
        </View>
      ) : mode === 'import' || mode === 'export' ? (
        <View style={styles.group}>
          <Txt variant="heading">
            {mode === 'import' ? 'Paste a round backup' : 'Copy your backup'}
          </Txt>
          <Txt color={c.secondary}>
            {mode === 'import'
              ? 'Paste the full text from PinHunter. Review what will be added before saving.'
              : 'Select and copy all the text. Store it somewhere private.'}
          </Txt>
          <TextInput
            multiline
            editable={mode === 'import'}
            selectTextOnFocus
            value={input}
            onChangeText={(value) => {
              type(value);
              fail('');
            }}
            accessibilityLabel="Round backup text"
            autoCorrect={false}
            autoCapitalize="none"
            spellCheck={false}
            style={{
              height: 155,
              padding: space.md,
              color: c.pearl,
              backgroundColor: c.slate,
              borderRadius: radius.small,
              fontSize: 15,
            }}
          />
          {mode === 'import' && (
            <Button
              label="Review backup"
              disabled={!input.trim()}
              onPress={() => {
                try {
                  setReview(parseBackup(input));
                  fail('');
                } catch {
                  fail(
                    'This isn’t a complete PinHunter round backup. Check the text and try again.',
                  );
                }
              }}
            />
          )}
          <Button secondary label={mode === 'import' ? 'Cancel' : 'Done'} onPress={reset} />
        </View>
      ) : (
        <>
          <View style={styles.group}>
            <Txt variant="heading">On this device</Txt>
            <Txt color={c.secondary}>
              Automatic saves continue during play. Keep a separate copy here to recover missing
              rounds.
            </Txt>
            {copy === undefined ? (
              <Txt>Checking backup…</Txt>
            ) : copy ? (
              <>
                <Txt variant="strong">{summary(copy.snapshot)}</Txt>
                <Txt color={c.secondary}>{new Date(copy.date).toLocaleString()}</Txt>
              </>
            ) : (
              <Txt>
                {unreadable ? 'Backup unreadable on this device.' : 'No separate backup yet.'}
              </Txt>
            )}
            {empty && <Txt>Start a round to create your first backup.</Txt>}
            <Button
              label={busy ? 'Working…' : 'Back up now'}
              disabled={busy || copy === undefined || empty}
              onPress={() => {
                if (copy || unreadable) {
                  reset();
                  change('replace');
                } else void save();
              }}
            />
            {copy && (
              <Button
                secondary
                label="Review saved backup"
                disabled={busy}
                onPress={() => {
                  reset();
                  setReview(copy.snapshot);
                }}
              />
            )}
          </View>
          <View style={styles.line} />
          <View style={styles.group}>
            <Txt variant="heading">Keep a copy elsewhere</Txt>
            <Txt color={c.secondary}>
              Deleting PinHunter can erase both local copies. Export your scorecards and active
              round as private text. Includes test cards and shot summaries. No GPS positions,
              profile or bag settings.
            </Txt>
            <Button
              label="Export rounds"
              secondary
              disabled={busy || empty}
              onPress={() =>
                run(async () => {
                  const text = exportBackup(data);
                  if (Platform.OS === 'web') {
                    type(text);
                    change('export');
                    return;
                  }
                  await Share.share({ message: text });
                })
              }
            />
            <Button
              label="Import rounds"
              secondary
              disabled={busy}
              onPress={() => {
                reset();
                change('import');
              }}
            />
          </View>
        </>
      )}
    </Screen>
  );
}

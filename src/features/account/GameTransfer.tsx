import { useRef, useState } from 'react';
import { Platform, Share, TextInput } from 'react-native';
import { Button, Txt, feedback } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { colors as c, radius, space } from '@/ui/theme';
import { useGame } from '@/services/GameProvider';
import { ArchiveFull } from '@/services/accountData';
import { useSync } from './SyncProvider';
import { exportGame, parseGame, planGame, type GameCopy } from './gameCopy';

type Review = { copy: GameCopy; description: string };
export function GameTransfer({ close }: { close: () => void }) {
  const { data, saved, commit } = useGame();
  const sync = useSync();
  const [step, select] = useState<'choose' | 'paste' | 'copy' | 'done'>('choose');
  const [review, setReview] = useState<Review>();
  const [input, type] = useState('');
  const [error, fail] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const ready = saved && !data.active && sync.status === 'done' && !sync.busy;
  async function run(work: () => Promise<void>) {
    if (!ready || lock.current) return;
    lock.current = true;
    setBusy(true);
    fail('');
    try {
      await work();
    } catch (e) {
      fail(
        e instanceof ArchiveFull
          ? 'This game would exceed the sync limit. Your current game is safe.'
          : 'Couldn’t complete the transfer. Check your copy and try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function preview() {
    try {
      const copy = parseGame(input);
      const plan = planGame(data, copy);
      if (!plan.available) return fail('Nothing new to copy. Your existing game stays the same.');
      setReview({ copy, description: plan.description });
    } catch (e) {
      if (e instanceof ArchiveFull) throw e;
      fail(
        'Paste a complete game export from Account settings. Round backups open in Round backups.',
      );
    }
  }
  async function restore() {
    if (!review) return;
    const ok = await commit((current) => {
      const plan = planGame(current, review.copy);
      if (current.active || !plan.available || plan.description !== review.description)
        throw Error('Review again');
      return plan.next;
    });
    if (!ok) return fail('Couldn’t save this copy. Check free space and review again.');
    type('');
    setReview(undefined);
    select('done');
    feedback('success');
  }
  async function send() {
    const text = exportGame(data);
    if (!text) return fail('Add a profile, bag or completed round before exporting.');
    if (Platform.OS === 'web') {
      type(text);
      select('copy');
      return;
    }
    await Share.share({ message: text });
  }
  return (
    <Sheet
      title="Move my game"
      close={close}
      busy={busy}
      scrollKey={review ? 4 : ['choose', 'paste', 'copy', 'done'].indexOf(step)}
    >
      {step === 'done' ? (
        <>
          <Txt accessibilityLiveRegion="polite">
            Saved on this device. Check for Synced before switching phones.
          </Txt>
          <Button label="Done" onPress={close} />
        </>
      ) : review ? (
        <>
          <Txt variant="heading">Add to my account?</Txt>
          <Txt>{review.description}</Txt>
          <Txt>
            Only import your own game. PinHunter will sync these additions. Existing details,
            scorecards and deletions stay intact.
          </Txt>
          <Button label="Add to my game" disabled={!ready || busy} onPress={() => run(restore)} />
        </>
      ) : step === 'choose' ? (
        <>
          <Txt>
            Changing from the private beta to the App Store? Export here first. In the new app,
            verify your account and import the text once.
          </Txt>
          <Txt color={c.secondary}>
            Your copy includes your golfer profile, bag and completed personal scorecards. Keep this
            plain text private. It can contain your name and shot summaries.
          </Txt>
          <Button label="Export my game" disabled={!ready || busy} onPress={() => run(send)} />
          <Button
            label="Import my game"
            secondary
            disabled={!ready || busy}
            onPress={() => {
              fail('');
              select('paste');
            }}
          />
        </>
      ) : (
        <>
          <Txt>
            {step === 'copy'
              ? 'Copy all the text and keep it somewhere private.'
              : 'Paste your private game export to review it.'}
          </Txt>
          <TextInput
            multiline
            autoCorrect={false}
            spellCheck={false}
            autoCapitalize="none"
            accessibilityLabel="Game export text"
            editable={step === 'paste' && !busy}
            value={input}
            onChangeText={(value) => {
              type(value);
              fail('');
            }}
            style={{
              height: 130,
              padding: space.md,
              borderRadius: radius.small,
              backgroundColor: c.slate,
              color: c.pearl,
              fontSize: 15,
            }}
          />
          {step === 'paste' && (
            <Button
              label="Review game"
              disabled={!ready || busy || !input.trim()}
              onPress={() => run(async () => preview())}
            />
          )}
        </>
      )}
      {!!error && (
        <Txt accessibilityRole="alert" color={c.danger}>
          {error}
        </Txt>
      )}
      {!ready && step !== 'done' && !busy && (
        <Txt accessibilityLiveRegion="polite">{sync.label} Return when your game is synced.</Txt>
      )}
      {step !== 'done' && (
        <Button
          label={step === 'copy' ? 'Done' : 'Cancel'}
          secondary
          disabled={busy}
          onPress={close}
        />
      )}
    </Sheet>
  );
}

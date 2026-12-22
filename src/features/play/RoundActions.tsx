import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useAccount } from '@/features/account/AccountProvider';
import { useGame } from '@/services/GameProvider';
import { changeRound } from '@/services/progress';
import { Button, Tap, Txt } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { colors } from '@/ui/theme';
import { personalCard, dateLabel, courseFor, roundLabel, type Round } from './golf';

function DeleteAction({
  busy,
  label,
  onPress,
}: {
  busy: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Tap
      accessibilityLabel={label}
      onPress={onPress}
      disabled={busy}
      style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}
    >
      <Txt color={colors.danger} variant="strong">
        {label}
      </Txt>
    </Tap>
  );
}

export function RoundActions({ round }: { round: Round }) {
  const { commit } = useGame();
  const { member } = useAccount();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState(false);
  const locked = useRef(false);
  const close = () => {
    if (!locked.current) {
      setConfirm(false);
      fail(false);
    }
  };
  async function save(action: 'delete' | 'exclude' | 'include') {
    if (locked.current) return;
    locked.current = true;
    fail(false);
    setBusy(true);
    const ok = await commit((d) => changeRound(d, round, action, !!member));
    if (ok && action === 'delete') {
      if (router.canGoBack()) router.back();
      else router.replace('/history');
      return;
    }
    locked.current = false;
    setBusy(false);
    fail(!ok);
  }
  const warning = error && (
    <Txt accessibilityRole="alert" color={colors.danger}>
      Couldn’t save this change. Check available storage and try again.
    </Txt>
  );
  return (
    <>
      {personalCard(round) && (
        <>
          <Button
            secondary
            disabled={busy}
            label={round.excluded ? 'Include in stats' : 'Exclude from stats'}
            onPress={() => void save(round.excluded ? 'include' : 'exclude')}
          />
          <Txt variant="caption" accessibilityLiveRegion="polite">
            {round.excluded
              ? 'Excluded from stats and your handicap estimate. You can include this round again.'
              : 'Excluding keeps the scorecard in History and removes it from stats and your handicap estimate.'}
          </Txt>
        </>
      )}
      {!confirm && warning}
      <DeleteAction
        label="Delete round"
        busy={busy}
        onPress={() => {
          fail(false);
          setConfirm(true);
        }}
      />
      {confirm && (
        <Sheet title="Delete this round?" close={close} busy={busy}>
          <Txt variant="strong">
            {courseFor(round.card).name} · {roundLabel(round)} · {dateLabel(round.date)}
          </Txt>
          <Txt>
            This removes the scorecard and its shots from{' '}
            {member ? 'this device and your private backup on the next sync' : 'this device'}.
            Previously shared results and exported copies stay separate.
          </Txt>
          {warning}
          <DeleteAction
            busy={busy}
            label={busy ? 'Deleting…' : 'Delete scorecard'}
            onPress={() => void save('delete')}
          />
          <Button label="Keep round" secondary disabled={busy} onPress={close} />
        </Sheet>
      )}
    </>
  );
}

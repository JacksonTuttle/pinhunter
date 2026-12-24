import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { sharedLogin } from '@/services/accounts';
import { Button, Options, SelectionMark, Tap, Txt, styles } from '@/ui/components';
import { Check, ChevronRight } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c, space } from '@/ui/theme';
import { courseFor, dateLabel, relativeLabel, roundLabel, type Length } from '../play/golf';
import { CompareScores, postDate } from './CompareScores';
import { canTestAccounts, useFriends } from './FriendsProvider';
import {
  periods,
  inPeriod,
  type Period,
  recentPosts,
  shareableRounds,
  standings,
  type SharedResults,
  type SharedScore,
} from './leaderboardModel';

type Account = NonNullable<ReturnType<typeof useFriends>['account']>;
type Action = { kind: 'share' | 'remove'; score: SharedScore };

type BoardProps = {
  openFriends: () => void;
  holes: Length;
  choose: (value: Length) => void;
};

export function Leaderboard(props: BoardProps) {
  const { account, foreground, offline, retry, loadingLinks } = useFriends();
  const focused = useIsFocused();
  if (!account)
    return (
      <View style={styles.group}>
        <Txt variant="heading" accessibilityRole="header">
          Best rounds with friends
        </Txt>
        <Txt color={c.secondary}>
          Compare your best shared scores to par. Nine and eighteen holes have separate standings.
          You choose which scores to share.
        </Txt>
        {sharedLogin ? (
          <Button label="Open Friends" onPress={props.openFriends} />
        ) : canTestAccounts() ? (
          <>
            <Txt variant="caption" color={c.lightGold}>
              Local testing · Use test credentials only.
            </Txt>
            <Button label="Sign in to Friends" onPress={props.openFriends} />
          </>
        ) : (
          <Txt variant="caption" color={c.secondary}>
            Friend leaderboards aren’t available in this build. Your scores stay private.
          </Txt>
        )}
      </View>
    );
  if (!focused || !foreground) return null;
  if (offline) return <BoardError retry={retry} />;
  if (loadingLinks) return <Txt color={c.secondary}>Loading standings…</Txt>;
  return <Board key={account.member.uid} account={account} {...props} />;
}

function BoardError({ retry }: { retry: () => void }) {
  return (
    <View style={styles.group}>
      <Txt accessibilityRole="alert">
        Couldn’t refresh the leaderboard. Check your connection and try again.
      </Txt>
      <Button secondary label="Retry" onPress={retry} />
    </View>
  );
}

function Board({ account, openFriends, holes, choose }: BoardProps & { account: Account }) {
  const { member, api } = account;
  const { data } = useGame();
  const { links } = useFriends();
  const [period, selectPeriod] = useState<Period>('All time');
  const [asOf, stamp] = useState(() => Date.now());
  const [results, show] = useState<SharedResults | null>(null);
  const [failed, fail] = useState(false);
  const [attempt, refresh] = useState(0);
  const [editing, edit] = useState(false);
  const [notice, announce] = useState('');
  // The existing foreground friendship refresh also invalidates the board.
  // Only the visible board reads scores. Never attach them to playing status.
  useEffect(() => {
    let current = true;
    api.readScores(links, true).then(
      (next) => {
        if (current) {
          stamp(Date.now());
          show(next);
          fail(false);
        }
      },
      () => {
        if (current) {
          show(null);
          fail(true);
        }
      },
    );
    return () => {
      current = false;
    };
  }, [api, links, attempt]);
  if (failed)
    return (
      <BoardError
        retry={() => {
          fail(false);
          refresh((n) => n + 1);
        }}
      />
    );
  if (!results)
    return (
      <Txt accessibilityRole="progressbar" color={c.secondary}>
        Loading shared scores…
      </Txt>
    );
  const visible = inPeriod(results, period, asOf);
  const posts = recentPosts(links, visible, holes);
  const rows = standings(member, links, visible, holes);
  const mine = (results.get(member.uid) ?? [])
    .filter((score) => score.holes === holes)
    .map(({ holes, relative }) => ({ holes, relative }))
    .sort((a, b) => a.relative - b.relative);
  const best = rows.find((row) => row.uid === member.uid)?.relative;
  const available = shareableRounds(data.rounds, holes).filter(
    ({ score }) => !mine.some((shared) => shared.relative === score.relative),
  );
  const connected = links.some((link) => link.kind === 'friend');
  return (
    <>
      <View style={styles.group}>
        <View style={[styles.between, { flexWrap: 'wrap', rowGap: 0 }]}>
          <Txt accessibilityRole="header" variant="heading">
            Best score to par
          </Txt>
          <View style={[styles.row, { flexWrap: 'wrap', columnGap: space.md }]}>
            {([9, 18] as const).map((n) => (
              <Tap
                key={n}
                style={{ justifyContent: 'center', alignItems: 'center' }}
                haptic={n !== holes}
                accessibilityState={{ selected: n === holes }}
                onPress={() => {
                  choose(n);
                  announce('');
                }}
              >
                <Txt variant="caption" color={n === holes ? c.lightGold : c.secondary}>
                  {n} holes
                </Txt>
                {n === holes && <SelectionMark />}
              </Tap>
            ))}
          </View>
        </View>
        <Options
          options={periods}
          selected={period}
          onSelect={selectPeriod}
          label={(v) => (v === 'All time' ? v : 'This ' + v.toLowerCase())}
        />
        <Txt variant="caption" color={c.secondary}>
          {period === 'All time'
            ? 'Best shared score per golfer'
            : period === 'Week'
              ? 'Shared since Monday, UTC'
              : 'Shared since the start of this month, UTC'}{' '}
          · No handicap adjustment
        </Txt>
        {rows.length ? (
          rows.map(({ rank, tied, relative, uid, name }) => {
            const player = uid === member.uid ? name + ' (you)' : name;
            const value = relativeLabel(relative);
            return (
              <View key={uid} style={styles.group}>
                <View style={styles.line} />
                <View
                  style={[styles.row, { minHeight: 44 }]}
                  accessible
                  accessibilityLabel={
                    (tied ? 'Tied for ' : 'Place ') +
                    rank +
                    ', ' +
                    player +
                    ', ' +
                    (relative === 0 ? 'even par' : value + ' to par')
                  }
                >
                  <Txt variant="strong" color={c.secondary} style={{ minWidth: 34 }}>
                    {tied ? 'T' : ''}
                    {rank}
                  </Txt>
                  <Txt variant="strong" style={{ flex: 1 }}>
                    {player}
                  </Txt>
                  <Txt variant="number" color={relative < 0 ? c.mint : c.lightGold}>
                    {value}
                  </Txt>
                </View>
              </View>
            );
          })
        ) : (
          <Txt>
            No {holes}-hole scores shared{' '}
            {period === 'All time' ? 'yet' : 'this ' + period.toLowerCase()}.
          </Txt>
        )}
      </View>
      {connected && (
        <CompareScores me={member} links={links} results={visible} holes={holes} period={period} />
      )}
      {posts.length > 0 && (
        <View style={styles.group}>
          <Txt accessibilityRole="header" variant="subheading">
            Recently shared · {holes} holes
          </Txt>
          {posts.map((post) => {
            const delta = best === undefined ? undefined : post.relative - best;
            return (
              <View key={post.peer + '-' + post.relative} style={styles.between}>
                <View style={{ flex: 1 }}>
                  <Txt variant="strong">{post.name}</Txt>
                  <Txt variant="caption" color={c.secondary}>
                    {postDate(post.published)} UTC
                  </Txt>
                  <Txt variant="caption" color={c.secondary}>
                    {delta === undefined
                      ? 'Shared score'
                      : delta === 0
                        ? 'Matches your shared best'
                        : Math.abs(delta) + (delta > 0 ? ' over' : ' under') + ' your shared best'}
                  </Txt>
                </View>
                <Txt variant="strong">{relativeLabel(post.relative)}</Txt>
              </View>
            );
          })}
        </View>
      )}
      {!connected && <Button secondary label="Add a friend" onPress={openFriends} />}
      <View style={styles.line} />
      <View style={styles.group}>
        <Txt variant="subheading" accessibilityRole="header">
          Your scores · All time
        </Txt>
        <Txt color={c.secondary} variant="caption">
          {mine.length
            ? 'Shared with accepted friends until you remove them. Edits to local rounds stay private.'
            : 'Private by default. Sharing a score is separate from playing status.'}
        </Txt>
        {!!mine.length || !!available.length ? (
          <Button
            label={mine.length ? 'Manage shared scores' : 'Share a score'}
            onPress={() => edit(true)}
          />
        ) : (
          <Txt color={c.secondary}>
            Finish a personal {holes}-hole round on a published course to share a score. Test scores
            and demo shots are excluded.
          </Txt>
        )}
        {!!notice && (
          <Txt color={c.mint} accessibilityLiveRegion="polite">
            {notice}
          </Txt>
        )}
        <Txt variant="caption" color={c.secondary}>
          {sharedLogin ? 'Sharing as @' + member.handle : 'Local test service · ' + member.name}
        </Txt>
      </View>
      {editing && (
        <ManageScores
          account={account}
          holes={holes}
          mine={mine}
          available={available}
          close={() => edit(false)}
          saved={(message) => {
            edit(false);
            announce(message);
            show(null);
            refresh((n) => n + 1);
          }}
        />
      )}
    </>
  );
}

function ManageScores({
  account,
  holes,
  mine,
  available,
  close,
  saved,
}: {
  account: Account;
  holes: Length;
  mine: SharedScore[];
  available: ReturnType<typeof shareableRounds>;
  close: () => void;
  saved: (message: string) => void;
}) {
  const [action, select] = useState<Action | null>(null);
  const [busy, working] = useState(false);
  const [error, fail] = useState(false);
  const lock = useRef(false);
  const remove = action?.kind === 'remove';
  async function submit() {
    if (!action || lock.current) return;
    lock.current = true;
    working(true);
    fail(false);
    try {
      if (remove) await account.api.removeScore(action.score);
      else await account.api.shareScore(action.score);
      saved(
        (remove ? 'Removed ' : 'Shared ') +
          (action.score.relative === 0 ? 'even par' : relativeLabel(action.score.relative)) +
          (remove ? ' from the leaderboard.' : ' with friends.'),
      );
    } catch {
      lock.current = false;
      working(false);
      fail(true);
    }
  }
  return (
    <Sheet
      title={holes + ' holes · Your scores'}
      busy={busy}
      close={close}
      footer={
        action && (
          <View style={styles.group}>
            <Txt variant="caption" color={c.secondary}>
              {remove
                ? 'Removing this result leaves your saved rounds intact.'
                : 'Share as ' +
                  account.member.name +
                  '. Current and future accepted friends can see the hole count, score to par and when you shared it until you remove it.'}
            </Txt>
            {error && (
              <Txt accessibilityRole="alert" color={c.danger}>
                Couldn’t confirm the change. Check your connection and try again.
              </Txt>
            )}
            <Button
              disabled={busy}
              label={
                busy
                  ? 'Saving…'
                  : (remove ? 'Remove ' : 'Share ') +
                    relativeLabel(action.score.relative) +
                    (remove ? '' : ' with friends')
              }
              onPress={submit}
            />
          </View>
        )
      }
    >
      {!!mine.length && (
        <View style={styles.group}>
          <Txt variant="subheading" accessibilityRole="header">
            Shared with friends
          </Txt>
          {mine.map((score) => (
            <Tap
              key={score.relative}
              accessibilityLabel={'Remove score ' + relativeLabel(score.relative)}
              style={styles.between}
              accessibilityState={{ selected: remove && action.score.relative === score.relative }}
              disabled={busy}
              onPress={() => {
                fail(false);
                select({ kind: 'remove', score });
              }}
            >
              <Txt variant="number">{relativeLabel(score.relative)}</Txt>
              <Txt variant="strong" color={c.lightGold}>
                Remove
              </Txt>
            </Tap>
          ))}
        </View>
      )}
      <View style={styles.group}>
        <Txt variant="subheading" accessibilityRole="header">
          On this device
        </Txt>
        <Txt variant="caption" color={c.secondary}>
          Choose your own round. Only the latest round for each score is listed. Local edits stay
          private.
        </Txt>
        {!available.length && <Txt color={c.secondary}>No other eligible {holes}-hole scores.</Txt>}
        {available.map(({ round, score }) => {
          const selected = action?.kind === 'share' && action.score.relative === score.relative;
          return (
            <Tap
              key={round.id}
              disabled={busy}
              accessibilityState={{ selected }}
              haptic
              onPress={() => {
                fail(false);
                select({ kind: 'share', score });
              }}
              style={[styles.row, { paddingVertical: space.sm }]}
            >
              <View style={{ flex: 1, gap: space.xs }}>
                <Txt variant="strong" color={selected ? c.lightGold : c.pearl}>
                  {courseFor(round.card).name}
                </Txt>
                <Txt color={c.secondary} variant="caption">
                  {dateLabel(round.date)} · {roundLabel(round)}
                </Txt>
              </View>
              <Txt variant="number" color={selected ? c.lightGold : c.pearl}>
                {relativeLabel(score.relative)}
              </Txt>
              {selected ? (
                <Check size={18} color={c.lightGold} />
              ) : (
                <ChevronRight size={17} color={c.secondary} />
              )}
            </Tap>
          );
        })}
      </View>
    </Sheet>
  );
}

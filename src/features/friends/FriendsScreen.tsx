import { useEffect, useRef, useState } from 'react';
import { TextInput, View, StyleSheet, Switch } from 'react-native';
import { Button, Screen, Txt, Tap, styles, Options } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { canTestAccounts, useFriends } from './FriendsProvider';
import { useGame } from '@/services/GameProvider';

import { useHandicap } from '../stats/HandicapRow';
import { handicapLabel } from '../profile/profile';
import { relativeLabel } from '../play/golf';
import type { Member } from '@/services/friends';

function message(error: unknown) {
  if (error instanceof Error) {
    if (error.message === 'invalid-handle')
      return 'Start with a letter. Use 3–20 letters, numbers or underscores.';
    if (error.message === 'taken') return 'That username is taken. Try another.';
    if (error.message === 'no-match') return 'No other golfer found. Check their exact @username.';
  }
  const code = typeof error === 'object' && error && 'code' in error ? error.code : null;
  if (code === 'auth/email-already-in-use') return 'That address is registered. Try signing in.';
  if (code === 'auth/invalid-email') return 'Check the email address.';
  if (code === 'auth/weak-password') return 'Use at least six characters.';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  )
    return 'Check your email and password.';
  if (code === 'permission-denied' || (error instanceof Error && error.message === 'invalid-code'))
    return 'Check the friend code and existing invitations.';
  return 'Can’t reach the local test service. Check the connection and try again.';
}

export default function FriendsScreen() {
  return (
    <Screen title="Friends" compactTitle="Friends" demo={false} back>
      <FriendsContent />
    </Screen>
  );
}

export function FriendsContent() {
  const { account, login, logout, links, offline, retry, share, setShare, live, setLive } =
    useFriends();
  const { data } = useGame();
  const [mode, select] = useState<'Sign in' | 'Create account'>('Sign in');
  const [name, setName] = useState(data.profile?.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [handle, setHandle] = useState('');
  const [mine, setMine] = useState<string>();
  const [posted, setPosted] = useState<number>();
  const [found, show] = useState<Member>();
  const estimate = useHandicap()?.value;
  useEffect(() => {
    if (!account) return;
    let current = true;
    account.api.ownDetails().then(
      ({ handle, estimate }) => {
        if (current) {
          setMine(handle ?? '');
          setPosted(Number.isFinite(estimate) ? estimate : undefined);
        }
      },
      () => {
        if (current) setError('Couldn’t load sharing settings. Check the local connection.');
      },
    );
    return () => {
      current = false;
    };
  }, [account]);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const create = mode === 'Create account';
  async function submit(task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      setError(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const enter = () =>
    submit(async () => {
      await login(email, password, create ? name.trim() : undefined);
      setPassword('');
      setEmail('');
    });
  const warning = error ? (
    <Txt accessibilityRole="alert" color={c.danger}>
      {error}
    </Txt>
  ) : null;
  const available = canTestAccounts();
  return (
    <>
      {!available ? (
        <Txt color={c.secondary}>
          Friends is in testing. Email and password sign-in is unavailable in this build. You can
          play and save rounds on this device without an account.
        </Txt>
      ) : (
        <>
          <Txt variant="caption" color={c.lightGold}>
            Local test service · Use test credentials only. Share scores separately on the
            leaderboard.
          </Txt>
          {!account ? (
            <View style={styles.group}>
              <Options
                options={['Sign in', 'Create account'] as const}
                selected={mode}
                onSelect={(next) => {
                  select(next);
                  setError('');
                }}
              />
              {create && (
                <TextInput
                  style={s.field}
                  accessibilityLabel="Display name"
                  value={name}
                  onChangeText={setName}
                  placeholder="Display name"
                  placeholderTextColor={c.secondary}
                  maxLength={32}
                />
              )}
              <TextInput
                style={s.field}
                accessibilityLabel="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor={c.secondary}
                autoCapitalize="none"
                keyboardType="email-address"
                autoCorrect={false}
              />
              <TextInput
                style={s.field}
                accessibilityLabel="Password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={c.secondary}
                autoCapitalize="none"
                onSubmitEditing={() => {
                  if (email.trim() && password && (!create || name.trim())) void enter();
                }}
              />
              {warning}
              <Button
                disabled={busy || !email.trim() || !password || (create && !name.trim())}
                label={busy ? 'Connecting…' : create ? 'Create test account' : 'Sign in'}
                onPress={enter}
              />
              <Txt color={c.secondary}>
                Connect by @username or friend code. Only accepted friends can see when you play,
                and only if you turn sharing on. Signing in lasts until the app closes.
              </Txt>
            </View>
          ) : (
            <>
              <View style={styles.group}>
                <Txt variant="heading">{account.member.name}</Txt>
                {mine ? (
                  <Txt selectable color={c.lightGold}>
                    @{mine}
                  </Txt>
                ) : (
                  mine !== undefined && (
                    <>
                      <TextInput
                        accessibilityLabel="Your username"
                        placeholder="Choose a username"
                        placeholderTextColor={c.secondary}
                        style={s.field}
                        autoCapitalize="none"
                        autoCorrect={false}
                        value={handle}
                        onChangeText={setHandle}
                      />
                      <Txt variant="caption" color={c.secondary}>
                        Your username is permanent. Test golfers can find you by exact name.
                      </Txt>
                      <Button
                        secondary
                        label="Save username"
                        disabled={busy || !handle.trim()}
                        onPress={() => submit(async () => setMine(await account.api.claim(handle)))}
                      />
                    </>
                  )
                )}
                <Txt variant="caption" color={c.secondary}>
                  Your friend code · Select to copy
                </Txt>
                <Txt selectable variant="strong" color={c.lightGold}>
                  {account.member.uid}
                </Txt>
                <View style={styles.between}>
                  <Txt variant="strong" style={{ flex: 1 }}>
                    Share when I play
                  </Txt>
                  <Switch
                    accessibilityLabel="Share when I play"
                    value={share}
                    onValueChange={setShare}
                    trackColor={{ true: c.forest }}
                  />
                </View>
                <Txt variant="caption" color={c.secondary}>
                  Friends can see “Playing now” during a round. Status expires within a few minutes
                  of inactivity. Your course and location stay private.
                </Txt>
                {share && (
                  <>
                    <View style={styles.between}>
                      <Txt variant="strong" style={{ flex: 1 }}>
                        Share live score
                      </Txt>
                      <Switch
                        accessibilityLabel="Share live score"
                        value={live}
                        onValueChange={setLive}
                        trackColor={{ true: c.forest }}
                      />
                    </View>
                    <Txt variant="caption" color={c.secondary}>
                      Only confirmed holes and score to par while playing. Both switches reset on
                      sign-out.
                    </Txt>
                  </>
                )}
                {mine !== undefined && (estimate !== undefined || posted !== undefined) && (
                  <>
                    <Txt variant="caption" color={c.secondary}>
                      {posted !== undefined
                        ? 'Friends can see your estimate of ' +
                          handicapLabel(posted) +
                          ' until you remove it.'
                        : 'Share just your current handicap estimate with accepted friends until you remove it.'}
                    </Txt>
                    {estimate !== undefined && estimate !== posted && (
                      <Button
                        secondary
                        label={
                          (posted !== undefined
                            ? 'Update shared estimate to '
                            : 'Share estimate of ') + handicapLabel(estimate)
                        }
                        disabled={busy}
                        onPress={() =>
                          submit(async () => {
                            await account.api.publishEstimate(estimate);
                            setPosted(estimate);
                          })
                        }
                      />
                    )}
                    {posted !== undefined && (
                      <Button
                        secondary
                        label="Remove shared estimate"
                        disabled={busy}
                        onPress={() =>
                          submit(async () => {
                            await account.api.publishEstimate();
                            setPosted(undefined);
                          })
                        }
                      />
                    )}
                  </>
                )}
              </View>
              {offline && <Button secondary label="Reconnect friends" onPress={retry} />}
              <View style={styles.line} />
              <View style={styles.group}>
                <Txt variant="heading">Add a friend</Txt>
                <TextInput
                  accessibilityLabel="Friend code or @username"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={code}
                  onChangeText={(s) => {
                    show(undefined);
                    setCode(s);
                  }}
                  style={s.field}
                  placeholder="@username or friend code"
                  placeholderTextColor={c.secondary}
                />
                {found && (
                  <Txt accessibilityLiveRegion="polite">
                    {found.name} · {code.trim()}
                  </Txt>
                )}
                <Button
                  disabled={busy || !code.trim()}
                  label={
                    busy
                      ? 'Working…'
                      : !found && code.trim().startsWith('@')
                        ? 'Find golfer'
                        : 'Send request'
                  }
                  onPress={() =>
                    submit(async () => {
                      if (code.trim().startsWith('@') && !found) {
                        show(await account.api.find(code));
                        return;
                      }
                      await account.api.invite(found?.uid ?? code);
                      show(undefined);
                      setCode('');
                    })
                  }
                />
                {warning}
              </View>
              {!links.length && (
                <Txt color={c.secondary}>Your friends and invitations will appear here.</Txt>
              )}
              {links.map((link) => (
                <View key={link.id} style={styles.group}>
                  <View style={styles.line} />
                  <Txt variant="strong">{link.name}</Txt>
                  <Txt color={link.playing ? c.mint : c.secondary}>
                    {link.kind === 'incoming'
                      ? 'Wants to be friends'
                      : link.kind === 'outgoing'
                        ? 'Request sent'
                        : link.playing
                          ? 'Playing now'
                          : 'Friends'}
                  </Txt>
                  {link.kind === 'friend' && link.live && (
                    <Txt variant="strong">
                      {relativeLabel(link.live.relative)} · {link.live.through} of {link.live.holes}{' '}
                      holes scored
                    </Txt>
                  )}
                  {link.kind === 'friend' && link.estimate !== undefined && (
                    <Txt variant="caption" color={c.secondary}>
                      Handicap estimate {handicapLabel(link.estimate)}
                      {estimate !== undefined ? ' · Yours ' + handicapLabel(estimate) : ''}
                    </Txt>
                  )}
                  <View style={[styles.row, { flexWrap: 'wrap' }]}>
                    {link.kind === 'incoming' && (
                      <Tap
                        disabled={busy}
                        onPress={() => submit(() => account.api.accept(link.id))}
                        style={s.action}
                      >
                        <Txt color={c.lightGold} variant="strong">
                          Accept
                        </Txt>
                      </Tap>
                    )}
                    <Tap
                      disabled={busy}
                      onPress={() => submit(() => account.api.remove(link.id))}
                      style={s.action}
                    >
                      <Txt color={c.secondary}>
                        {link.kind === 'friend'
                          ? 'Remove friend'
                          : link.kind === 'incoming'
                            ? 'Decline'
                            : 'Cancel request'}
                      </Txt>
                    </Tap>
                  </View>
                </View>
              ))}
              <Button
                secondary
                disabled={busy}
                label="Sign out"
                onPress={() =>
                  submit(async () => {
                    await logout();
                    setMine(undefined);
                    setPosted(undefined);
                    setHandle('');
                    show(undefined);
                    setCode('');
                  })
                }
              />
            </>
          )}
        </>
      )}
    </>
  );
}
const s = StyleSheet.create({
  field: {
    fontFamily: 'Body',
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: space.sm,
    color: c.pearl,
    borderBottomWidth: 1,
    borderColor: c.stroke,
  },
  action: { justifyContent: 'center', paddingRight: space.lg },
});

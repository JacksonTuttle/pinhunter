import { useRef, useState } from 'react';
import { TextInput, View, StyleSheet, Switch, Platform } from 'react-native';
import { Button, Screen, Txt, Tap, styles, Options } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { useFriends } from './FriendsProvider';
import { useGame } from '@/services/GameProvider';

function message(error: unknown) {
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
  const { account, login, logout, links, offline, retry, share, setShare } = useFriends();
  const { data } = useGame();
  const [mode, select] = useState<'Sign in' | 'Create account'>('Sign in');
  const [name, setName] = useState(data.profile?.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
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
  const available =
    __DEV__ &&
    (Platform.OS === 'web'
      ? typeof window !== 'undefined' &&
        ['localhost', '127.0.0.1'].includes(window.location.hostname)
      : !!process.env.EXPO_PUBLIC_FRIENDS_EMULATOR_HOST);
  return (
    <Screen title="Friends" compactTitle="Friends" demo={false} back>
      {!available ? (
        <Txt color={c.secondary}>
          Friend accounts are in local testing. Play and saved rounds are available on this device.
        </Txt>
      ) : (
        <>
          <Txt variant="caption" color={c.lightGold}>
            Local test service · Use test credentials only. Your rounds stay on this device.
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
                Connect by friend code. Only accepted friends can see when you play, and only if you
                turn sharing on. Signing in lasts until the app closes.
              </Txt>
            </View>
          ) : (
            <>
              <View style={styles.group}>
                <Txt variant="heading">{account.member.name}</Txt>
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
                  of inactivity. Course, scores and location stay private.
                </Txt>
              </View>
              {offline && <Button secondary label="Reconnect friends" onPress={retry} />}
              <View style={styles.line} />
              <View style={styles.group}>
                <Txt variant="heading">Add a friend</Txt>
                <TextInput
                  accessibilityLabel="Friend code"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={code}
                  onChangeText={setCode}
                  style={s.field}
                  placeholder="Paste their friend code"
                  placeholderTextColor={c.secondary}
                />
                <Button
                  disabled={busy || !code.trim()}
                  label={busy ? 'Working…' : 'Send request'}
                  onPress={() =>
                    submit(async () => {
                      await account.api.invite(code);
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
              <Button secondary disabled={busy} label="Sign out" onPress={() => submit(logout)} />
            </>
          )}
        </>
      )}
    </Screen>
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

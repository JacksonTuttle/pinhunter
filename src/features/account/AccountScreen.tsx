import { ScoutCourses } from '../courses/ScoutCourses';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, TextInput, StyleSheet, View, Keyboard } from 'react-native';
import * as Apple from 'expo-apple-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, router } from 'expo-router';
import { Button, Screen, Tap, Txt, styles, feedback } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { colors as c, radius, space } from '@/ui/theme';
import {
  accounts,
  accountsEnabled,
  appleEnabled,
  googleOptions,
  sharedLogin,
  sandbox,
} from '@/services/accounts';
import { GameTransfer } from './GameTransfer';
import { guestTransfer } from './guestTransfer';
import type { Progress } from '@/services/progress';
import { guestGame, useGame } from '@/services/GameProvider';
import { EmailVerification } from './EmailVerification';
import GoogleButton from './GoogleButton';
import { useAccount } from './AccountProvider';
import { useFriends } from '../friends/FriendsProvider';
import { useSync } from './SyncProvider';

type Form = 'Sign in' | 'Create account' | 'Reset password';
function explain(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
  switch (code) {
    case 'ERR_REQUEST_CANCELED':
      return '';
    case 'auth/account-exists-with-different-credential':
      return 'Sign in with your original login. You can connect Google from Account settings.';
    case 'auth/credential-already-in-use':
      return 'That Google account already has a PinHunter login. Your accounts are still separate.';
    case 'auth/provider-already-linked':
      return 'Google is already connected. Sign out and sign in again to refresh your account.';
    case 'auth/user-mismatch':
    case 'google/mismatch':
      return 'Choose the Google account that matches your PinHunter email.';
    case 'google/changed':
      return 'Your sign-in changed. Open Account settings and try again.';
    case 'auth/operation-not-allowed':
    case 'google/incomplete':
      return 'This sign-in option is unavailable. Try again later or scout a course.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Check your email and password or reset your password.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Try a longer password with a mix of letters, digits and symbols.';
    case 'auth/email-already-in-use':
      return 'Try signing in or resetting your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/requires-recent-login':
      return 'Please sign in again before deleting your account.';
    case 'auth/network-request-failed':
      return 'Check your connection and try again. Saved rounds stay on this device.';
    default:
      return 'Couldn’t complete this request. Check your connection and try again.';
  }
}
function Link({
  title,
  press,
  disabled,
  danger = false,
}: {
  title: string;
  press: () => void;
  disabled: boolean;
  danger?: boolean;
}) {
  return (
    <Tap style={{ justifyContent: 'center' }} onPress={press} disabled={disabled}>
      <Txt variant="strong" color={danger ? c.danger : c.lightGold}>
        {title}
      </Txt>
    </Tap>
  );
}

export default function AccountScreen() {
  const { member, send, failed, dismissPrompt, linkGoogle, signedOut } = useAccount();
  useEffect(() => {
    dismissPrompt();
  }, [dismissPrompt]);
  const { data, saved, commit } = useGame();
  const sync = useSync();
  const friends = useFriends();
  const [form, choose] = useState<Form>('Sign in');
  const [email, address] = useState(''),
    [password, secret] = useState('');
  const [error, fail] = useState(''),
    [notice, say] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const passwordInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [visible, reveal] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') reveal(false);
    });
    return () => subscription.remove();
  }, [visible]);
  const [confirm, show] = useState<'erase' | 'logout' | 'import' | 'connect'>();
  const [moveGame, setMoveGame] = useState(false);
  const [guestCopy, previewGuest] = useState<Progress>();
  const [includeDraft, setIncludeDraft] = useState(false);
  const transfer = guestCopy && guestTransfer(data, guestCopy, includeDraft);
  const [apple, allowApple] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios' || !appleEnabled) return;
    let active = true;
    void Apple.isAvailableAsync()
      .then((available) => {
        if (active) allowApple(available);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  if (!accountsEnabled) return <Redirect href="/" />;
  if (!member && signedOut) return <Redirect href="/welcome" />;
  const create = form === 'Create account',
    reset = form === 'Reset password';
  const blocked = busy || !saved || failed;
  const googleErase = member?.google && !!googleOptions;
  const needsPassword =
    confirm === 'connect' || (confirm === 'erase' && !member?.apple && !googleErase);
  const unavailable = confirm === 'erase' && needsPassword && !member?.password;
  function switchTo(next: Form) {
    reveal(false);
    choose(next);
    fail('');
    say('');
    secret('');
  }
  function close() {
    reveal(false);
    show(undefined);
    previewGuest(undefined);
    setIncludeDraft(false);
    secret('');
    fail('');
  }
  async function run(action: () => Promise<void>) {
    if (locked.current || blocked) return;
    locked.current = true;
    reveal(false);
    Keyboard.dismiss();
    setBusy(true);
    fail('');
    say('');
    try {
      await action();
      feedback('success');
    } catch (e) {
      fail(explain(e));
    } finally {
      secret('');
      setBusy(false);
      locked.current = false;
    }
  }
  function submit() {
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return fail('Enter a valid email address.');
    if (sandbox && !cleaned.toLowerCase().endsWith('@example.test'))
      return fail('Use a disposable address ending in @example.test.');
    if (!reset && !password) return fail('Enter your password.');
    if (create && password.length < 8) return fail('Use at least 8 characters.');
    void run(async () => {
      if (reset) {
        await accounts().reset(cleaned);
        say('If this address has an account, check your email for a reset link.');
      } else {
        const created = await accounts().signIn(cleaned, password, create);
        if (created) await send(created);
      }
    });
  }
  function signInWithGoogle() {
    void run(async () => {
      const pending = await accounts().google();
      if (pending) await send(pending);
    });
  }
  async function confirmAction() {
    if (!member || sync.busy) return;
    const { prefix } = member;
    if (confirm === 'connect') {
      await linkGoogle(prefix, password);
      close();
      return;
    }
    if (confirm === 'logout') {
      if (sharedLogin) await friends.logout();
      await accounts().logout();
      return;
    }
    if (confirm === 'erase') {
      await accounts().erase(prefix, password);
      const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(prefix));
      if (keys.length) await AsyncStorage.multiRemove(keys);
      return;
    }
    if (!guestCopy || !transfer?.available || !member.verified || sync.status !== 'done') return;
    const ok = await commit((current) => guestTransfer(current, guestCopy, includeDraft).next);
    if (!ok) throw Error('Could not import');
    close();
    say('Copied from this phone · ' + transfer.description);
  }
  const passwordField = (
    <View style={{ gap: space.xs }}>
      <Txt variant="caption" color={c.secondary}>
        {create ? 'Password · 8+ characters' : 'Password'}
      </Txt>
      <View style={s.password}>
        <TextInput
          ref={passwordInput}
          style={[s.input, { flex: 1, minWidth: 0 }]}
          keyboardAppearance="dark"
          accessibilityLabel="Password"
          placeholder="Password"
          placeholderTextColor={c.secondary}
          textContentType={create ? 'newPassword' : 'password'}
          autoComplete={create ? 'new-password' : 'current-password'}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          value={password}
          onChangeText={secret}
          editable={!busy}
          onSubmitEditing={confirm ? undefined : submit}
          returnKeyType="done"
        />
        <Tap
          style={s.reveal}
          disabled={busy}
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          onPress={() => reveal(!visible)}
        >
          <Txt variant="strong" color={c.lightGold}>
            {visible ? 'Hide' : 'Show'}
          </Txt>
        </Tap>
      </View>
    </View>
  );
  const warning = error ? (
    <Txt accessibilityRole="alert" color={c.danger}>
      {error}
    </Txt>
  ) : null;
  return (
    <Screen
      title={member ? (member.verified ? 'Account settings' : 'Check your email') : form}
      back
      compactTitle="Account"
      demo={false}
    >
      {sandbox && (
        <Txt color={c.lightGold}>
          Local test only. Use a made-up @example.test address and a disposable password.
        </Txt>
      )}
      {failed && (
        <Txt accessibilityRole="alert">Sign-in is unavailable. You can still scout courses.</Txt>
      )}
      {member ? (
        <>
          <View style={styles.group}>
            {!member.verified ? (
              <EmailVerification member={member} disabled={blocked} />
            ) : (
              <>
                <Txt variant="strong" selectable>
                  {member.email}
                </Txt>
                {member.google ? (
                  <Txt color={c.mint} accessibilityLiveRegion="polite">
                    Google connected
                  </Txt>
                ) : (
                  !member.apple && (
                    <Txt color={c.mint} accessibilityLiveRegion="polite">
                      Email verified
                    </Txt>
                  )
                )}
                <Txt color={c.secondary} accessibilityLiveRegion="polite">
                  {sync.label}
                </Txt>
                <Txt color={c.secondary}>
                  Your profile, bag, display and gameplay settings, and completed personal rounds
                  sync privately. A round in progress stays on this device.
                </Txt>
                {sync.status === 'conflict' ? (
                  <>
                    <Button
                      disabled={blocked}
                      label="Keep this device’s edits"
                      onPress={() => sync.retry('device')}
                    />
                    <Button
                      disabled={blocked}
                      secondary
                      label="Keep cloud edits"
                      onPress={() => sync.retry('cloud')}
                    />
                  </>
                ) : (
                  !data.active && (
                    <Button
                      disabled={blocked || sync.busy}
                      secondary
                      label="Sync now"
                      onPress={() => sync.retry()}
                    />
                  )
                )}
                {sharedLogin &&
                  sync.status === 'done' &&
                  !friends.account &&
                  !friends.checking &&
                  !data.active && (
                    <Link
                      title="Choose a Friends username"
                      disabled={blocked}
                      press={() => router.push('/friends')}
                    />
                  )}
                {sync.status === 'done' && (
                  <Link
                    title="Move my game"
                    disabled={blocked || sync.busy}
                    press={() => setMoveGame(true)}
                  />
                )}
                {sync.status === 'done' && (
                  <Link
                    title="Copy guest rounds and setup"
                    disabled={blocked}
                    press={() =>
                      run(async () => {
                        const snapshot = await guestGame.read();
                        if (!guestTransfer(data, snapshot, true).available) {
                          say('No new guest rounds or setup to copy.');
                          return;
                        }
                        previewGuest(snapshot);
                        show('import');
                      })
                    }
                  />
                )}
              </>
            )}
            {member.verified ? (
              <Button label="Go to Home" disabled={busy} onPress={() => router.replace('/')} />
            ) : (
              <Link title="Go to Home" disabled={busy} press={() => router.replace('/')} />
            )}
          </View>
          <View style={styles.line} />
          {googleOptions &&
            member.verified &&
            member.password &&
            !member.google &&
            !member.apple && (
              <Link
                title="Connect Google"
                disabled={blocked || sync.busy}
                press={() => show('connect')}
              />
            )}
          <Link title="Sign out" disabled={blocked || sync.busy} press={() => show('logout')} />
          <Link
            title="Delete account"
            danger
            disabled={blocked || sync.busy}
            press={() => show('erase')}
          />
        </>
      ) : (
        <SignInForm
          form={form}
          switchTo={switchTo}
          guest={() => router.replace('/')}
          login={{
            email,
            address,
            busy,
            blocked,
            submit,
            passwordField,
            focusPassword: () => passwordInput.current?.focus(),
            warning,
            google: signInWithGoogle,
            apple: apple
              ? () =>
                  run(async () => {
                    const pending = await accounts().apple();
                    if (pending) await send(pending);
                  })
              : undefined,
          }}
        />
      )}
      <Link title="Privacy policy" disabled={busy} press={() => router.push('/help?policy=1')} />
      {!!notice && <Txt accessibilityLiveRegion="polite">{notice}</Txt>}
      {member && !confirm && warning}
      {moveGame && member?.verified && (
        <GameTransfer key={member.prefix} close={() => setMoveGame(false)} />
      )}
      {confirm && member && (
        <Sheet
          title={
            confirm === 'erase'
              ? 'Delete account?'
              : confirm === 'logout'
                ? 'Sign out?'
                : confirm === 'connect'
                  ? 'Connect Google?'
                  : 'Copy guest data?'
          }
          busy={busy}
          close={close}
        >
          <Txt>
            {confirm === 'erase'
              ? 'Permanently remove your login, cloud scores and this account’s local saves, including any unfinished round.' +
                (sharedLogin
                  ? ' Your Friends profile, connections and shared results will also be removed.'
                  : '') +
                ' Guest data stays here.'
              : confirm === 'logout'
                ? 'Your profile and account rounds will be hidden until you sign back in. You can still scout courses.'
                : confirm === 'connect'
                  ? 'Enter your PinHunter password, then choose the Google account for ' +
                    member.email +
                    '. You can use either login to access the same rounds.'
                  : 'Copy only your own rounds and setup. Your current details and original guest save will stay intact.'}
          </Txt>
          {confirm === 'import' && (
            <>
              {transfer?.canIncludeDraft && (
                <Tap
                  style={styles.between}
                  accessibilityRole="checkbox"
                  accessibilityLabel="Include unfinished round"
                  accessibilityState={{ checked: includeDraft }}
                  onPress={() => setIncludeDraft(!includeDraft)}
                  disabled={busy}
                >
                  <Txt>Include unfinished round</Txt>
                  <Txt color={c.lightGold}>{includeDraft ? 'Yes' : 'No'}</Txt>
                </Tap>
              )}
              <Txt variant="strong" color={c.lightGold}>
                {transfer?.description || 'No items selected'}
              </Txt>
            </>
          )}
          {confirm === 'erase' && googleErase && (
            <Txt>
              Confirm with Google to disconnect PinHunter. Your Google account stays active.
            </Txt>
          )}
          {unavailable ? (
            <Txt>Use the version with your original sign-in method to confirm deletion.</Txt>
          ) : (
            needsPassword && passwordField
          )}
          {warning}
          <Button
            disabled={
              blocked ||
              sync.busy ||
              unavailable ||
              (confirm === 'import' && (!transfer?.available || sync.status !== 'done')) ||
              (needsPassword && !password)
            }
            label={
              confirm === 'erase'
                ? 'Permanently delete'
                : confirm === 'logout'
                  ? 'Sign out'
                  : confirm === 'connect'
                    ? 'Connect Google'
                    : 'Copy to my account'
            }
            onPress={() => run(confirmAction)}
          />
          <Button secondary disabled={busy} label="Cancel" onPress={close} />
        </Sheet>
      )}
    </Screen>
  );
}
const noop = () => {};
type LoginActions = {
  email: string;
  address: (value: string) => void;
  busy: boolean;
  blocked: boolean;
  submit: () => void;
  google: () => void;
  apple?: () => void;
  passwordField: React.ReactNode;
  focusPassword: () => void;
  warning: React.ReactNode;
};

// Without login actions this is a read-only view. It has no access to the
// session, autofill, OAuth picker, verification email or password reset.
function SignInForm({
  form,
  switchTo,
  guest,
  login,
}: {
  form: Form;
  switchTo: (form: Form) => void;
  guest: () => void;
  login?: LoginActions;
}) {
  const create = form === 'Create account',
    reset = form === 'Reset password';
  const busy = login?.busy ?? false;
  const blocked = !login || login.blocked;
  return (
    <>
      <Txt color={c.secondary}>
        {reset
          ? 'We’ll email you a link to choose a new password.'
          : login?.apple
            ? 'Use the same sign-in method each time to open your golfer profile and saved rounds.'
            : googleOptions
              ? 'Sign in with Google or email to open your golfer profile.'
              : create
                ? 'Your account includes your golfer profile. Verify your email to sync your game.'
                : 'Sign in to open your golfer profile, bag and saved rounds.'}
      </Txt>
      {googleOptions && !reset && <GoogleButton disabled={blocked} press={login?.google ?? noop} />}
      {login?.apple && !reset && (
        <View pointerEvents={blocked ? 'none' : 'auto'} accessibilityElementsHidden={blocked}>
          <Apple.AppleAuthenticationButton
            buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={radius.medium}
            style={{ height: 52 }}
            onPress={blocked ? noop : login.apple}
          />
        </View>
      )}
      <View style={styles.group}>
        {googleOptions && !reset && (
          <Txt variant="strong">
            {create ? 'Create an account with email' : 'Sign in with email'}
          </Txt>
        )}
        <View style={{ gap: space.xs }}>
          <Txt variant="caption" color={c.secondary}>
            Email
          </Txt>
          <TextInput
            style={s.input}
            accessibilityLabel="Email"
            keyboardAppearance="dark"
            placeholder="you@example.com"
            placeholderTextColor={c.secondary}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType={login ? 'emailAddress' : 'none'}
            autoComplete={login ? 'email' : 'off'}
            autoCorrect={false}
            returnKeyType={reset ? 'done' : 'next'}
            submitBehavior={reset ? 'blurAndSubmit' : 'submit'}
            onSubmitEditing={reset ? login?.submit : login?.focusPassword}
            value={login?.email ?? ''}
            onChangeText={login?.address}
            editable={!!login && !busy}
          />
        </View>
        {!reset &&
          (login?.passwordField ?? (
            <TextInput
              style={s.input}
              accessibilityLabel="Password"
              placeholder={create ? 'Password · 8+ characters' : 'Password'}
              placeholderTextColor={c.secondary}
              editable={false}
              autoComplete="off"
              textContentType="none"
            />
          ))}
        {create && googleOptions && (
          <Txt variant="caption" color={c.secondary}>
            We’ll email a verification link before your game syncs.
          </Txt>
        )}
        {login?.warning}
        <Button
          label={busy ? 'Please wait…' : reset ? 'Send reset link' : form}
          disabled={blocked}
          onPress={login?.submit ?? noop}
        />
      </View>
      <View style={[styles.between, { flexWrap: 'wrap' }]}>
        <Link
          title={create || reset ? 'Sign in' : 'Create account'}
          disabled={busy}
          press={() => switchTo(create || reset ? 'Sign in' : 'Create account')}
        />
        {!create && !reset && (
          <Link title="Forgot password?" disabled={busy} press={() => switchTo('Reset password')} />
        )}
      </View>
      {login ? (
        <ScoutCourses secondary disabled={busy} />
      ) : (
        <Button secondary label="Scout a course" disabled={busy} onPress={guest} />
      )}
    </>
  );
}

export function AccountPreview({ back, guest }: { back: () => void; guest: () => void }) {
  const [form, choose] = useState<Form>('Sign in');
  return (
    <Screen
      back={back}
      title={form}
      compactTitle="Account preview"
      demo={false}
      subtitle="Preview only · Sign-in and email delivery are off."
    >
      <SignInForm form={form} switchTo={choose} guest={guest} />
    </Screen>
  );
}
const s = StyleSheet.create({
  password: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.elevated,
    borderRadius: radius.medium,
  },
  reveal: { paddingHorizontal: space.md, justifyContent: 'center' },
  input: {
    fontFamily: 'Body',
    fontSize: 17,
    color: c.pearl,
    backgroundColor: c.elevated,
    borderRadius: radius.medium,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 52,
  },
});

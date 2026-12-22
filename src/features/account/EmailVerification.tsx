import { useEffect, useRef, useState } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { accounts, type GolferAccount } from '@/services/accounts';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { colors as c, space, radius } from '@/ui/theme';
import { useAccount } from './AccountProvider';
import { verificationError } from './verification';

function RetryEmail({ prefix, disabled }: { prefix: string; disabled: boolean }) {
  const { delivery, send } = useAccount();
  const until = delivery?.retryAt ?? 0;
  const [tick, update] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      const time = Date.now();
      update(time);
      if (time >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  const seconds = Math.min(60, Math.ceil((until - tick) / 1000));
  const sending = delivery?.state === 'sending';
  if (seconds > 0)
    return (
      <View style={{ minHeight: 44, justifyContent: 'center' }}>
        <Txt color={c.secondary} variant="caption">
          Resend in {seconds}s
        </Txt>
      </View>
    );
  const label = sending
    ? 'Sending…'
    : delivery?.state === 'failed'
      ? 'Try sending again'
      : 'Resend email';
  return (
    <Tap
      accessibilityLabel={label}
      disabled={disabled || sending}
      style={{ justifyContent: 'center' }}
      onPress={() => void send(prefix)}
    >
      <Txt variant="strong" color={c.lightGold}>
        {label}
      </Txt>
    </Tap>
  );
}

export function EmailVerification({
  member,
  disabled,
}: {
  member: GolferAccount;
  disabled: boolean;
}) {
  const { refresh, delivery } = useAccount();
  const [link, paste] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('');
  const lock = useRef(false);
  const sending = delivery?.state === 'sending';
  const issue =
    delivery?.state === 'failed'
      ? 'Your account is ready, but we couldn’t send the email. Check your connection and try again.'
      : delivery?.state === 'limited'
        ? 'Too many emails requested. Wait a few minutes before trying again.'
        : '';
  async function check(value: string | null) {
    if (lock.current || disabled) return;
    lock.current = true;
    Keyboard.dismiss();
    setChecking(true);
    setNote('');
    try {
      if (value !== null) {
        paste('');
        await accounts().confirmLink(member.prefix, value);
      }
      if (!(await refresh(value !== null)))
        setNote(
          'Still waiting for confirmation. Open the newest email from PinHunter, then return here.',
        );
    } catch (error) {
      setNote(verificationError(error));
    } finally {
      setChecking(false);
      lock.current = false;
    }
  }
  const blocked = disabled || checking;
  return (
    <>
      <View style={{ gap: space.xs }}>
        <Txt color={c.secondary} accessibilityLiveRegion="polite">
          {sending
            ? 'Sending a verification email to'
            : delivery?.state === 'sent'
              ? 'Verification email sent to'
              : 'Verify the email for this account'}
        </Txt>
        <Txt variant="strong" selectable>
          {member.email}
        </Txt>
      </View>
      {!!issue && (
        <Txt accessibilityRole="alert" color={c.danger}>
          {issue}
        </Txt>
      )}
      <Txt>Open the link in the PinHunter email, then come back. We’ll check automatically.</Txt>
      {link === null ? (
        <Button
          label={checking ? 'Checking…' : 'Check verification'}
          disabled={blocked}
          onPress={() => void check(null)}
        />
      ) : (
        <>
          <Txt variant="strong" accessibilityRole="header">
            Use a copied link
          </Txt>
          <Txt color={c.secondary}>
            Paste the full link from the verification email you requested. Keep it private.
          </Txt>
          <TextInput
            accessibilityLabel="Verification link"
            placeholder="Paste verification link"
            placeholderTextColor={c.secondary}
            autoCorrect={false}
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="off"
            textContentType="none"
            secureTextEntry
            value={link}
            maxLength={4096}
            onChangeText={paste}
            editable={!blocked}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (link.trim()) void check(link);
            }}
            style={{
              fontFamily: 'Body',
              fontSize: 17,
              minHeight: 52,
              paddingHorizontal: space.lg,
              paddingVertical: space.md,
              color: c.pearl,
              backgroundColor: c.elevated,
              borderRadius: radius.medium,
            }}
          />
          <Button
            label={checking ? 'Checking…' : 'Verify email'}
            disabled={blocked || !link.trim()}
            onPress={() => void check(link)}
          />
          <Tap
            disabled={blocked}
            onPress={() => {
              paste(null);
              setNote('');
            }}
            style={{ justifyContent: 'center' }}
          >
            <Txt variant="strong" color={c.lightGold}>
              Cancel
            </Txt>
          </Tap>
        </>
      )}
      {!!note && (
        <Txt accessibilityRole="alert" color={c.lightGold}>
          {note}
        </Txt>
      )}
      <View style={styles.line} />
      <View style={{ gap: space.sm }}>
        <Txt variant="strong" accessibilityRole="header">
          Missing email or link won’t open?
        </Txt>
        <Txt color={c.secondary}>
          Check Spam or Junk. If you recognize the email you requested, move it to your inbox. You
          can also copy the link and use it here.
        </Txt>
        <View style={[styles.between, { flexWrap: 'wrap' }]}>
          {link === null && (
            <Tap
              disabled={blocked}
              style={{ justifyContent: 'center' }}
              onPress={() => {
                paste('');
                setNote('');
              }}
            >
              <Txt variant="strong" color={c.lightGold}>
                Use a copied link
              </Txt>
            </Tap>
          )}
          <RetryEmail prefix={member.prefix} disabled={blocked} />
        </View>
      </View>
    </>
  );
}

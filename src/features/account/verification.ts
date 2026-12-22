// Only use codes from our configured Firebase handler. Never open a pasted URL
// or trust a redirect, API key or user identity supplied by the link.
export function verificationCode(text: string, project: string, key: string) {
  const local = project === 'demo-pinhunter';
  const handler = local
    ? 'http://127.0.0.1:9099/emulator/action'
    : 'https://' + project + '.firebaseapp.com/__/auth/action';
  const link = text.trim();
  if (link.length > 4096 || !link.startsWith(handler + '?') || /[\s#\\]/.test(link)) return null;
  const params = new Map<string, string>();
  for (const part of link.slice(handler.length + 1).split('&')) {
    const eq = part.indexOf('=');
    const name = part.slice(0, eq);
    if (eq < 1 || !['apiKey', 'mode', 'oobCode', 'lang'].includes(name) || params.has(name))
      return null;
    params.set(name, part.slice(eq + 1));
  }
  const code = params.get('oobCode');
  return params.get('apiKey') === (local ? 'fake-api-key' : key) &&
    params.get('mode') === 'verifyEmail' &&
    code &&
    /^[A-Za-z0-9_-]{1,1024}$/.test(code)
    ? code
    : null;
}

export type Delivery = {
  prefix: string;
  state: 'sending' | 'sent' | 'limited' | 'failed';
  retryAt: number;
};

// Keep the cooldown in the account provider so it survives leaving the screen.
// Delivery is a request acknowledgement. Only a Firebase refresh can verify.
export function verificationSender(
  send: (prefix: string) => Promise<void>,
  notify: (state: Delivery) => void,
  now = Date.now,
) {
  let latest: Delivery | undefined;
  return async (prefix: string) => {
    if (latest?.prefix === prefix && (latest.state === 'sending' || latest.retryAt > now())) return;
    const request: Delivery = { prefix, state: 'sending', retryAt: 0 };
    latest = request;
    notify(request);
    let state: Delivery['state'] = 'sent';
    try {
      await send(prefix);
    } catch (error) {
      state =
        error instanceof Error && 'code' in error && error.code === 'auth/too-many-requests'
          ? 'limited'
          : 'failed';
    }
    if (latest !== request) return;
    latest = { prefix, state, retryAt: state === 'failed' ? 0 : now() + 60000 };
    notify(latest);
  };
}

// Ignore repeated active notifications (and inactive-to-background transitions).
// An automatic check never interrupts a round or displays a network error.
export function onVerificationReturn(current: string | null, check: () => Promise<boolean>) {
  let active = false;
  function change(state: string | null) {
    const entering = !active && state === 'active';
    active = state === 'active';
    if (entering) void check().catch(() => {});
  }
  change(current);
  return change;
}

export function verificationError(error: unknown) {
  const code = error instanceof Error && 'code' in error ? error.code : undefined;
  switch (code) {
    case 'auth/network-request-failed':
      return 'Couldn’t check your email. Reconnect and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'This link has expired or was already used. Check your status or request a new email.';
    case 'verification/mismatch':
      return 'Use the full verification link from the email sent to this account.';
    case 'auth/user-token-expired':
    case 'auth/invalid-user-token':
      return 'Sign in again to finish verifying your email.';
    default:
      return 'Couldn’t check your email. Try again in a moment.';
  }
}

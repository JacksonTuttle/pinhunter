import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { onVerificationReturn, verificationSender, type Delivery } from './verification';
import {
  prepareAccounts,
  accounts,
  accountsEnabled,
  appleEnabled,
  type GolferAccount,
} from '@/services/accounts';
import { Loading } from '@/ui/components';

type Identity = {
  member: GolferAccount | null;
  failed: boolean;
  verificationPrompt: boolean;
  signedOut: boolean;
  dismissSignOut: () => void;
  dismissPrompt: () => void;
  linkGoogle: (prefix: string, password: string) => Promise<void>;
  delivery?: Delivery;
  send: (prefix: string) => Promise<void>;
  refresh: (afterConfirmation?: boolean) => Promise<boolean>;
};
const AccountContext = createContext<Identity | null>(null);
export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw Error('Missing account provider');
  return value;
}
export function AccountProvider({ children }: { children: ReactNode }) {
  const [member, set] = useState<GolferAccount | null | undefined>(
    accountsEnabled ? undefined : null,
  );
  const [failed, fail] = useState(false);
  const [signedOut, showWelcome] = useState(false);
  const dismissSignOut = useCallback(() => showWelcome(false), []);
  const [verificationPrompt, prompt] = useState(false);
  const dismissPrompt = useCallback(() => prompt(false), []);
  const [delivery, notify] = useState<Delivery>();
  const [send] = useState(() => verificationSender((prefix) => accounts().resend(prefix), notify));
  const pending = member && !member.verified ? member.prefix : undefined;
  const checking = useRef<{ prefix: string; task: Promise<boolean> } | undefined>(undefined);
  const refresh = useCallback(
    async (afterConfirmation = false) => {
      if (!pending) return false;
      if (checking.current?.prefix === pending) {
        if (!afterConfirmation) return checking.current.task;
        // A foreground check could have started before Firebase applied the code.
        if (await checking.current.task.catch(() => false)) return true;
      }
      const task = accounts()
        .refresh(pending)
        .then((next) => {
          if (next.verified) set((current) => (current?.prefix === next.prefix ? next : current));
          return next.verified;
        });
      checking.current = { prefix: pending, task };
      try {
        return await task;
      } finally {
        if (checking.current?.task === task) checking.current = undefined;
      }
    },
    [pending],
  );

  useEffect(() => {
    if (!pending) return;
    const subscription = AppState.addEventListener(
      'change',
      onVerificationReturn(AppState.currentState ?? null, refresh),
    );
    return () => subscription.remove();
  }, [pending, refresh]);
  useEffect(() => {
    if (!accountsEnabled) return;
    let off: (() => void) | undefined;
    let active = true;
    let guest: boolean | undefined;
    prepareAccounts()
      .then((client) => {
        if (active)
          off = client.observe((who) => {
            if (!active) return;
            // Switching saves remounts the navigator. Only a new sign-in from
            // scouting should take the golfer straight to verification.
            prompt(guest === true && !!who && !who.verified);
            if (who) showWelcome(false);
            else if (guest === false) showWelcome(true);
            guest = who === null;
            set(who);
          });
      })
      .catch(() => {
        if (active) {
          fail(true);
          set(null);
        }
      });
    return () => {
      active = false;
      off?.();
    };
  }, []);
  const applePrefix = appleEnabled && member?.apple ? member.prefix : undefined;
  useEffect(() => {
    if (!applePrefix) return;
    // Loss of connectivity alone is not evidence that Apple revoked access.
    const check = () =>
      void accounts()
        .checkApple(applePrefix)
        .catch(() => {});
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    let listening = true;
    let stop: (() => void) | undefined;
    void import('expo-apple-authentication')
      .then((apple) => {
        if (!listening) return;
        const listener = apple.addRevokeListener(check);
        stop = () => listener.remove();
      })
      .catch(() => {});
    return () => {
      listening = false;
      subscription.remove();
      stop?.();
    };
  }, [applePrefix]);
  if (member === undefined) return <Loading label="Opening your game" />;
  return (
    <AccountContext.Provider
      key={member?.prefix ?? 'guest'}
      value={{
        member,
        signedOut,
        dismissSignOut,
        refresh,
        failed,
        verificationPrompt,
        dismissPrompt,
        async linkGoogle(prefix, password) {
          const linked = await accounts().linkGoogle(prefix, password);
          set((current) => (current?.prefix === linked.prefix ? linked : current));
        },
        delivery: delivery?.prefix === pending ? delivery : undefined,
        send,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

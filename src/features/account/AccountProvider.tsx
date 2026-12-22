import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
  prepareAccounts,
  accounts,
  accountsEnabled,
  type GolferAccount,
} from '@/services/accounts';
import { Loading } from '@/ui/components';

type Identity = { member: GolferAccount | null; refresh: () => Promise<boolean>; failed: boolean };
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
  useEffect(() => {
    if (!accountsEnabled) return;
    let off: (() => void) | undefined;
    let active = true;
    prepareAccounts()
      .then((client) => {
        if (active) off = client.observe(set);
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
  if (member === undefined) return <Loading label="Opening your game" />;
  async function refresh() {
    if (!member) return false;
    const next = await accounts().refresh(member.prefix);
    set((current) => (current?.prefix === next.prefix ? next : current));
    return next.verified;
  }
  return (
    <AccountContext.Provider key={member?.prefix ?? 'guest'} value={{ member, refresh, failed }}>
      {children}
    </AccountContext.Provider>
  );
}
